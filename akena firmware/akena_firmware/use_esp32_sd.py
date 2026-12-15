from pathlib import Path
import shutil
Import("env")

avr_sd = Path(env.subst("$PROJECT_LIBDEPS_DIR")) / env.subst("$PIOENV") / "SD"
if avr_sd.is_dir():
    shutil.rmtree(avr_sd)
