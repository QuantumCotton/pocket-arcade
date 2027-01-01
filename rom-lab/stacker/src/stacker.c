/*---------------------------------------------------------------------------------
    STACKER - an original one-screen falling-block puzzle for the Super Nintendo.

    Built with PVSnesLib 4.8.0.  All graphics (tiles, font, palettes) are generated
    by tools/gen_tiles.py into src/tiles_data.c; the game draws everything through a
    single 32x32 BG1 tilemap buffer that is DMA'd to VRAM when it changes.

    Controls: D-pad Left/Right move, Down soft-drops, A rotates, B hard-drops,
              Start pauses / restarts.
    Pieces (original names and colours): PIPE, BOX, TIP, SNAKE, ZIG, HOOK, ELBOW.
---------------------------------------------------------------------------------*/
#include <snes.h>

/* ---- generated assets (tools/gen_tiles.py) ---- */
extern const u8 stacker_tiles[6144];
extern const u16 stacker_palette[128];
extern const u8 big_lut[26];         /* 'A'..'Z' -> big glyph index, 0xFF = none */
extern const u8 shape_cells_flat[224]; /* [piece][rotation][cell][2] = (x, y) */

/* ---- tile ids ---- */
#define T_EMPTY 0x00
#define T_FLOOR 0x01
#define T_BLOCK 0x02
#define T_GHOST 0x03
#define T_FLASH 0x04
#define T_TL 0x08
#define T_TR 0x09
#define T_T  0x0A
#define T_L  0x0B
#define BIG_BASE 0x80

/* ---- tilemap attributes ---- */
#define FLIPX 0x4000
#define FLIPY 0x8000
#define PALB(n) ((u16)(n) << 10)

/* ---- well geometry in map tiles (interior) ---- */
#define WX 10
#define WY 3
#define WW 10
#define WH 18

/* ---- game states ---- */
#define ST_TITLE 0
#define ST_PLAY 1
#define ST_CLEAR 2
#define ST_PAUSE 3
#define ST_OVER 4

#define PIECE_BOX 1

/* ---- constants ---- */
const u16 speed_table[15] = {48, 42, 36, 30, 26, 22, 18, 14, 11, 9, 8, 7, 6, 5, 4};
const u16 line_pts[5] = {0, 100, 300, 500, 800};
const s8 wall_kicks[5] = {0, -1, 1, -2, 2};
const char str_logo[8] = "STACKER";
const char str_press[12] = "PRESS START";
const char str_blanks[12] = "           ";

/* ---- variables ---- */
u16 mapbuf[32 * 32];
u8 board[WH][WW];
u8 state, dirty, blink_on;
u16 frame;
u8 cur_id, cur_rot, cur_x, cur_y;
u8 next_id;
u8 bag[7], bag_pos;
u32 score;
u16 lines, level, grav_speed, grav_timer;
u8 lock_timer, lock_resets, grounded;
u8 das_l, das_r;
u8 flash_timer, n_clear, clear_rows[4];
u16 pad, pdown;
u8 numbuf[8];

/* ---- prototypes ---- */
u8 fits(u8 id, u8 rot, s16 px, s16 py);
void map_set(u8 x, u8 y, u16 e);
void draw_text(u8 x, u8 y, const char *s, u8 pal);
void draw_text_center_ex(u8 y, const char *s, u8 blank);
void draw_big(u8 x, u8 y, const char *s, u8 pal, u8 blank);
void draw_big_center(u8 y, const char *s, u8 pal, u8 blank);
void draw_frame(u8 x0, u8 y0, u8 w, u8 h);
void draw_number(u8 x, u8 y, u32 v, u8 digits, u8 pal);
void draw_cell(u8 x, u8 y);
void draw_board(void);
u8 ghost_y(void);
void piece_draw(void);
void piece_erase(void);
void draw_next(void);
void draw_hud(void);
void draw_play_static(void);
void draw_title(void);
void draw_over_panel(void);
void draw_pause_panel(void);
void flash_draw(u8 on);
u8 bag_next(void);
void moved_reset(void);
void spawn_piece(void);
void game_over(void);
void lock_piece(void);
void finish_clear(void);
u8 try_move(s8 dx, s8 dy);
u8 try_rotate(void);
void hard_drop(void);
void new_game(void);
void play_frame(void);
void blink_step(u8 big, u8 y);

/*---------------------------------------------------------------------------------*/
u8 fits(u8 id, u8 rot, s16 px, s16 py)
{
    u8 i = 0, k;
    while (i < 4)
    {
        k = ((id * 4 + rot) * 4 + i) * 2;
        s16 nx = px + shape_cells_flat[k];
        s16 ny = py + shape_cells_flat[k + 1];
        if ((nx < 0) || (nx >= WW) || (ny < 0) || (ny >= WH))
            return 0;
        if (board[ny][nx] != 0)
            return 0;
        i += 1;
    }
    return 1;
}

/*---------------------------------------------------------------------------------*/
void map_set(u8 x, u8 y, u16 e)
{
    if ((x < 32) && (y < 32))
    {
        mapbuf[((u16)y << 5) + x] = e;
        dirty = 1;
    }
}

/*---------------------------------------------------------------------------------*/
void draw_text(u8 x, u8 y, const char *s, u8 pal)
{
    u8 c;
    while (*s != 0)
    {
        c = (u8)(*s);
        if ((c < 0x20) || (c > 0x7F))
            c = 0x20;
        map_set(x, y, ((u16)c) | PALB(pal));
        x += 1;
        s += 1;
    }
}

/*---------------------------------------------------------------------------------*/
void draw_text_center_ex(u8 y, const char *s, u8 blank)
{
    u8 n = 0;
    const char *p = s;
    while (*p != 0)
    {
        n += 1;
        p += 1;
    }
    if (blank)
        draw_text((u8)((32 - n) >> 1), y, str_blanks, 0);
    else
        draw_text((u8)((32 - n) >> 1), y, s, 0);
}

/*---------------------------------------------------------------------------------*/
void draw_big(u8 x, u8 y, const char *s, u8 pal, u8 blank)
{
    u8 c, bi;
    u16 base;
    while (*s != 0)
    {
        c = (u8)(*s);
        bi = 0xFF;
        if ((c >= 'A') && (c <= 'Z'))
            bi = big_lut[c - 'A'];
        if (blank)
        {
            map_set(x, y, 0);
            map_set(x + 1, y, 0);
            map_set(x, y + 1, 0);
            map_set(x + 1, y + 1, 0);
        }
        else if (bi != 0xFF)
        {
            base = BIG_BASE + (bi * 4);
            map_set(x, y, base | PALB(pal));
            map_set(x + 1, y, (base + 1) | PALB(pal));
            map_set(x, y + 1, (base + 2) | PALB(pal));
            map_set(x + 1, y + 1, (base + 3) | PALB(pal));
        }
        x += 2;
        s += 1;
    }
}

/*---------------------------------------------------------------------------------*/
void draw_big_center(u8 y, const char *s, u8 pal, u8 blank)
{
    u8 n = 0;
    const char *p = s;
    while (*p != 0)
    {
        n += 1;
        p += 1;
    }
    draw_big((u8)((32 - (n << 1)) >> 1), y, s, pal, blank);
}

/*---------------------------------------------------------------------------------*/
void draw_frame(u8 x0, u8 y0, u8 w, u8 h)
{
    u8 x, y;
    map_set(x0, y0, T_TL);
    map_set(x0 + w - 1, y0, T_TR);
    map_set(x0, y0 + h - 1, T_TR | FLIPY);
    map_set(x0 + w - 1, y0 + h - 1, T_TL | FLIPX | FLIPY);
    x = x0 + 1;
    while (x < (u8)(x0 + w - 1))
    {
        map_set(x, y0, T_T);
        map_set(x, y0 + h - 1, T_T | FLIPY);
        x += 1;
    }
    y = y0 + 1;
    while (y < (u8)(y0 + h - 1))
    {
        map_set(x0, y, T_L);
        map_set(x0 + w - 1, y, T_L | FLIPX);
        y += 1;
    }
}

/*---------------------------------------------------------------------------------*/
void draw_number(u8 x, u8 y, u32 v, u8 digits, u8 pal)
{
    u8 i = digits;
    numbuf[digits] = 0;
    while (i > 0)
    {
        i -= 1;
        numbuf[i] = (u8)('0' + (v % 10));
        v = v / 10;
    }
    draw_text(x, y, (const char *)numbuf, pal);
}

/*---------------------------------------------------------------------------------*/
void draw_cell(u8 x, u8 y)
{
    u8 v = board[y][x];
    if (v == 0)
        map_set(WX + x, WY + y, T_FLOOR);
    else
        map_set(WX + x, WY + y, T_BLOCK | PALB(v));
}

/*---------------------------------------------------------------------------------*/
void draw_board(void)
{
    u8 x = 0, y = 0;
    while (y < WH)
    {
        x = 0;
        while (x < WW)
        {
            draw_cell(x, y);
            x += 1;
        }
        y += 1;
    }
}

/*---------------------------------------------------------------------------------*/
u8 ghost_y(void)
{
    s16 gy = cur_y;
    while (fits(cur_id, cur_rot, cur_x, gy + 1) != 0)
        gy += 1;
    return (u8)gy;
}

/*---------------------------------------------------------------------------------*/
void piece_draw(void)
{
    u8 i = 0, k;
    u8 gy = ghost_y();
    while (i < 4)
    {
        k = ((cur_id * 4 + cur_rot) * 4 + i) * 2;
        if (gy != cur_y)
            map_set(WX + cur_x + shape_cells_flat[k], WY + gy + shape_cells_flat[k + 1], T_GHOST | PALB(cur_id + 1));
        i += 1;
    }
    i = 0;
    while (i < 4)
    {
        k = ((cur_id * 4 + cur_rot) * 4 + i) * 2;
        map_set(WX + cur_x + shape_cells_flat[k], WY + cur_y + shape_cells_flat[k + 1], T_BLOCK | PALB(cur_id + 1));
        i += 1;
    }
}

/*---------------------------------------------------------------------------------*/
void piece_erase(void)
{
    u8 i = 0, k;
    u8 gy = ghost_y();
    while (i < 4)
    {
        k = ((cur_id * 4 + cur_rot) * 4 + i) * 2;
        draw_cell(cur_x + shape_cells_flat[k], gy + shape_cells_flat[k + 1]);
        draw_cell(cur_x + shape_cells_flat[k], cur_y + shape_cells_flat[k + 1]);
        i += 1;
    }
}

/*---------------------------------------------------------------------------------*/
void draw_next(void)
{
    u8 i = 0, k, cx, cy, minx = 9, maxx = 0, miny = 9, maxy = 0, ox, oy;
    while (i < 16)
    {
        map_set(23 + (i & 3), 4 + (i >> 2), T_FLOOR);
        i += 1;
    }
    i = 0;
    while (i < 4)
    {
        k = (next_id * 16) + i * 2; /* rotation 0 */
        cx = shape_cells_flat[k];
        cy = shape_cells_flat[k + 1];
        if (cx < minx) minx = cx;
        if (cx > maxx) maxx = cx;
        if (cy < miny) miny = cy;
        if (cy > maxy) maxy = cy;
        i += 1;
    }
    ox = 23 + (u8)((4 - (maxx - minx + 1)) >> 1);
    oy = 4 + (u8)((4 - (maxy - miny + 1)) >> 1);
    i = 0;
    while (i < 4)
    {
        k = (next_id * 16) + i * 2;
        map_set(ox + shape_cells_flat[k] - minx, oy + shape_cells_flat[k + 1] - miny, T_BLOCK | PALB(next_id + 1));
        i += 1;
    }
}

/*---------------------------------------------------------------------------------*/
void draw_hud(void)
{
    draw_next();
    draw_number(22, 11, score, 6, 0);
    draw_number(22, 14, (u32)level, 2, 0);
    draw_number(22, 17, (u32)lines, 3, 0);
}

/*---------------------------------------------------------------------------------*/
void draw_play_static(void)
{
    u16 i = 0;
    u8 x, y, k;
    while (i < 1024)
    {
        mapbuf[i] = 0;
        i += 1;
    }
    y = 0;
    while (y < WH)
    {
        x = 0;
        while (x < WW)
        {
            mapbuf[((u16)(WY + y) << 5) + (WX + x)] = T_FLOOR;
            x += 1;
        }
        y += 1;
    }
    draw_frame(WX - 1, WY - 1, WW + 2, WH + 2);
    draw_frame(22, 3, 6, 6);
    draw_text(23, 2, "NEXT", 0);
    draw_text(22, 10, "SCORE", 0);
    draw_text(22, 13, "LEVEL", 0);
    draw_text(22, 16, "LINES", 0);
    k = 0;
    while (k < 7)
    {
        map_set(1 + k, 0, ((u16)(u8)str_logo[k]) | PALB(k + 1));
        k += 1;
    }
    draw_board();
    draw_hud();
    dirty = 1;
}

/*---------------------------------------------------------------------------------*/
void draw_title(void)
{
    u16 i = 0;
    u8 k, bi;
    while (i < 1024)
    {
        mapbuf[i] = 0;
        i += 1;
    }
    k = 0;
    while (k < 7)
    {
        bi = big_lut[str_logo[k] - 'A'];
        draw_big(9 + k * 2, 4, &str_logo[k], k + 1, 0);
        k += 1;
    }
    draw_text_center_ex(8, "A FALLING BLOCK PUZZLE", 0);
    draw_big_center(12, str_press, 0, 0);
    draw_text_center_ex(17, "ARROWS MOVE  A ROTATE  B DROP", 0);
    k = 0;
    while (k < 32)
    {
        map_set(k, 27, T_BLOCK | PALB((k % 7) + 1));
        if ((k & 1) == 0)
            map_set(k, 26, T_BLOCK | PALB(((k + 3) % 7) + 1));
        k += 1;
    }
    blink_on = 1;
    dirty = 1;
}

/*---------------------------------------------------------------------------------*/
void draw_over_panel(void)
{
    u8 x, y;
    x = 6;
    while (x < 26)
    {
        y = 8;
        while (y < 18)
        {
            map_set(x, y, T_FLOOR);
            y += 1;
        }
        x += 1;
    }
    draw_frame(5, 7, 22, 12);
    draw_big_center(9, "GAME OVER", 0, 0);
    draw_text(8, 12, "SCORE", 0);
    draw_number(15, 12, score, 6, 0);
    draw_text(8, 14, "LEVEL", 0);
    draw_number(14, 14, (u32)level, 2, 0);
    draw_text(17, 14, "LINES", 0);
    draw_number(23, 14, (u32)lines, 3, 0);
    draw_text_center_ex(16, str_press, 0);
    blink_on = 1;
}

/*---------------------------------------------------------------------------------*/
void draw_pause_panel(void)
{
    u8 x, y;
    x = 10;
    while (x < 22)
    {
        y = 12;
        while (y < 16)
        {
            map_set(x, y, T_FLOOR);
            y += 1;
        }
        x += 1;
    }
    draw_frame(9, 11, 14, 6);
    draw_big_center(12, "PAUSE", 0, 0);
    draw_text_center_ex(15, str_press, 0);
}

/*---------------------------------------------------------------------------------*/
void flash_draw(u8 on)
{
    u8 i = 0, x, r;
    while (i < n_clear)
    {
        r = clear_rows[i];
        x = 0;
        while (x < WW)
        {
            if (on)
                map_set(WX + x, WY + r, T_FLASH);
            else
                map_set(WX + x, WY + r, T_BLOCK | PALB(board[r][x]));
            x += 1;
        }
        i += 1;
    }
}

/*---------------------------------------------------------------------------------*/
u8 bag_next(void)
{
    u8 i, j, t, r;
    if (bag_pos >= 7)
    {
        i = 0;
        while (i < 7)
        {
            bag[i] = i;
            i += 1;
        }
        i = 6;
        while (i > 0)
        {
            j = (u8)(rand() % (u16)(i + 1));
            t = bag[i];
            bag[i] = bag[j];
            bag[j] = t;
            i -= 1;
        }
        bag_pos = 0;
    }
    r = bag[bag_pos];
    bag_pos += 1;
    return r;
}

/*---------------------------------------------------------------------------------*/
void moved_reset(void)
{
    if ((fits(cur_id, cur_rot, cur_x, cur_y + 1) == 0) && (lock_resets < 8))
    {
        lock_timer = 20;
        lock_resets += 1;
    }
}

/*---------------------------------------------------------------------------------*/
void spawn_piece(void)
{
    cur_id = next_id;
    next_id = bag_next();
    cur_rot = 0;
    cur_x = 3;
    cur_y = 0;
    grav_timer = grav_speed;
    lock_timer = 0;
    lock_resets = 0;
    grounded = 0;
    draw_hud();
    piece_draw();
    if (fits(cur_id, cur_rot, cur_x, cur_y) == 0)
        game_over();
}

/*---------------------------------------------------------------------------------*/
void game_over(void)
{
    state = ST_OVER;
    draw_over_panel();
}

/*---------------------------------------------------------------------------------*/
void lock_piece(void)
{
    u8 i = 0, k, x, y, full;
    while (i < 4)
    {
        k = ((cur_id * 4 + cur_rot) * 4 + i) * 2;
        board[cur_y + shape_cells_flat[k + 1]][cur_x + shape_cells_flat[k]] = cur_id + 1;
        i += 1;
    }
    piece_erase();
    n_clear = 0;
    y = 0;
    while (y < WH)
    {
        full = 1;
        x = 0;
        while (x < WW)
        {
            if (board[y][x] == 0)
                full = 0;
            x += 1;
        }
        if (full)
        {
            clear_rows[n_clear] = y;
            n_clear += 1;
        }
        y += 1;
    }
    if (n_clear)
    {
        state = ST_CLEAR;
        flash_timer = 40;
        flash_draw(1);
    }
    else
        spawn_piece();
}

/*---------------------------------------------------------------------------------*/
void finish_clear(void)
{
    u8 n = WH, src, dst, iscl, i, x, newlevel;
    u16 pts;
    dst = WH - 1;
    while (n > 0)
    {
        n -= 1;
        src = n;
        iscl = 0;
        i = 0;
        while (i < n_clear)
        {
            if (clear_rows[i] == src)
                iscl = 1;
            i += 1;
        }
        if (iscl == 0)
        {
            if (src != dst)
            {
                x = 0;
                while (x < WW)
                {
                    board[dst][x] = board[src][x];
                    x += 1;
                }
            }
            dst -= 1;
        }
    }
    i = 0;
    while (i <= dst)
    {
        x = 0;
        while (x < WW)
        {
            board[i][x] = 0;
            x += 1;
        }
        i += 1;
    }
    pts = line_pts[n_clear] * level;
    score += pts;
    lines += n_clear;
    newlevel = (u8)(1 + (lines / 10));
    if (newlevel > 15)
        newlevel = 15;
    if (newlevel != level)
    {
        level = newlevel;
        grav_speed = speed_table[level - 1];
    }
    draw_board();
    state = ST_PLAY;
    spawn_piece();
}

/*---------------------------------------------------------------------------------*/
u8 try_move(s8 dx, s8 dy)
{
    s16 nx = (s16)cur_x + dx;
    s16 ny = (s16)cur_y + dy;
    if (fits(cur_id, cur_rot, nx, ny) == 0)
        return 0;
    piece_erase();
    cur_x = (u8)nx;
    cur_y = (u8)ny;
    piece_draw();
    if (dy == 0)
        moved_reset();
    return 1;
}

/*---------------------------------------------------------------------------------*/
u8 try_rotate(void)
{
    u8 nr, k = 0;
    s16 nx, ny;
    if (cur_id == PIECE_BOX)
        return 0;
    nr = (cur_rot + 1) & 3;
    while (k < 5)
    {
        nx = (s16)cur_x + wall_kicks[k];
        if (fits(cur_id, nr, nx, cur_y))
        {
            piece_erase();
            cur_rot = nr;
            cur_x = (u8)nx;
            piece_draw();
            moved_reset();
            return 1;
        }
        k += 1;
    }
    ny = (s16)cur_y - 1;
    if (fits(cur_id, nr, cur_x, ny))
    {
        piece_erase();
        cur_rot = nr;
        cur_y = (u8)ny;
        piece_draw();
        moved_reset();
        return 1;
    }
    return 0;
}

/*---------------------------------------------------------------------------------*/
void hard_drop(void)
{
    piece_erase();
    while (fits(cur_id, cur_rot, cur_x, cur_y + 1))
    {
        cur_y += 1;
        score += 2;
    }
    piece_draw();
    lock_piece();
}

/*---------------------------------------------------------------------------------*/
void new_game(void)
{
    u8 y = 0, x;
    while (y < WH)
    {
        x = 0;
        while (x < WW)
        {
            board[y][x] = 0;
            x += 1;
        }
        y += 1;
    }
    score = 0;
    lines = 0;
    level = 1;
    grav_speed = speed_table[0];
    bag_pos = 7;
    next_id = bag_next();
    srand((u16)(frame + 1));
    das_l = 0;
    das_r = 0;
    state = ST_PLAY;
    draw_play_static();
    spawn_piece();
}

/*---------------------------------------------------------------------------------*/
void play_frame(void)
{
    u8 g;
    if (pdown & KEY_START)
    {
        state = ST_PAUSE;
        draw_pause_panel();
        return;
    }
    if (pdown & KEY_LEFT)
    {
        try_move(-1, 0);
        das_l = 16;
    }
    else if (pad & KEY_LEFT)
    {
        if (das_l)
            das_l -= 1;
        else
        {
            try_move(-1, 0);
            das_l = 5;
        }
    }
    if (pdown & KEY_RIGHT)
    {
        try_move(1, 0);
        das_r = 16;
    }
    else if (pad & KEY_RIGHT)
    {
        if (das_r)
            das_r -= 1;
        else
        {
            try_move(1, 0);
            das_r = 5;
        }
    }
    if (pdown & KEY_A)
        try_rotate();
    if (pdown & KEY_B)
    {
        hard_drop();
        return;
    }
    if (pad & KEY_DOWN)
    {
        if (try_move(0, 1))
        {
            score += 1;
            grav_timer = grav_speed;
        }
    }
    g = (u8)(fits(cur_id, cur_rot, cur_x, cur_y + 1) == 0);
    if (g)
    {
        if (grounded == 0)
            lock_timer = 20;
        else
        {
            if (lock_timer)
                lock_timer -= 1;
            if (lock_timer == 0)
            {
                lock_piece();
                return;
            }
        }
    }
    else
    {
        grav_timer -= 1;
        if (grav_timer == 0)
        {
            grav_timer = grav_speed;
            try_move(0, 1);
        }
    }
    grounded = g;
}

/*---------------------------------------------------------------------------------*/
void blink_step(u8 big, u8 y)
{
    u8 v = (u8)((frame >> 5) & 1);
    if (v == blink_on)
        return;
    blink_on = v;
    if (big)
        draw_big_center(y, str_press, 0, (u8)(v == 0));
    else
        draw_text_center_ex(y, str_press, (u8)(v == 0));
}

/*---------------------------------------------------------------------------------*/
int main(void)
{
    /* screen off, load generated tiles and palettes into VRAM / CGRAM */
    setBrightness(0);
    WaitForVBlank();
    dmaClearVram();
    dmaCopyVram((u8 *)stacker_tiles, 0x1000, 6144);
    dmaCopyCGram((u8 *)stacker_palette, 0, 256);

    /* one 16-color BG, 32x32 tilemap at $0000, tiles at $1000 */
    bgSetMapPtr(0, 0x0000, SC_32x32);
    bgSetGfxPtr(0, 0x1000);
    setMode(BG_MODE1, 0);
    bgSetDisable(1);
    bgSetDisable(2);

    state = ST_TITLE;
    draw_title();
    WaitForVBlank();
    dmaCopyVram((u8 *)mapbuf, 0x0000, 0x800);
    dirty = 0;
    setScreenOn();

    while (1)
    {
        WaitForVBlank();
        frame += 1;
        pad = padsCurrent(0);
        pdown = padsDown(0);

        switch (state)
        {
        case ST_TITLE:
            blink_step(1, 12);
            if (pdown & KEY_START)
                new_game();
            break;
        case ST_PLAY:
            play_frame();
            break;
        case ST_CLEAR:
            flash_timer -= 1;
            if ((flash_timer & 7) == 0)
                flash_draw((u8)((flash_timer >> 3) & 1));
            if (flash_timer == 0)
                finish_clear();
            break;
        case ST_PAUSE:
            blink_step(0, 15);
            if (pdown & KEY_START)
            {
                state = ST_PLAY;
                draw_play_static();
                piece_draw();
            }
            break;
        case ST_OVER:
            blink_step(0, 16);
            if (pdown & KEY_START)
                new_game();
            break;
        }

#ifdef STACKER_DEBUG_HEARTBEAT
        if ((frame & 0x3F) == 0)
            draw_number(1, 24, (u32)frame, 5, 0); /* on-screen frame counter, test builds only */
#endif

        if (dirty)
        {
            dmaCopyVram((u8 *)mapbuf, 0x0000, 0x800);
            dirty = 0;
        }
    }
    return 0;
}
