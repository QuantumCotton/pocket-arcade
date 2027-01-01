ifeq ($(strip $(PVSNESLIB_HOME)),)
$(error "Please create an environment variable PVSNESLIB_HOME by following this guide: https://github.com/alekmaul/pvsneslib/wiki/Installation")
endif

# ROMNAME and ROMTITLE are used by snes_rules to generate the ROM header
export ROMNAME := STACKER
export ROMTITLE := STACKER

include ${PVSNESLIB_HOME}/devkitsnes/snes_rules

.PHONY: all

all: buildWithSummary
buildActual: $(OBJS) $(ROMNAME).sfc

clean: cleanBuildRes cleanRom cleanLogs
