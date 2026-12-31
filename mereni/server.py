"""Spustí hlavní model stejně jako Golem, ale mezipaměť relací ukládá do složky měření, ne do dat uživatele.

python -X utf8 mereni/server.py <kořen Golema> <složka měření> [port]
"""
import argparse
import subprocess
import sys
from pathlib import Path

golem, target = (Path(p).resolve() for p in sys.argv[1:3])
port = int(sys.argv[3]) if len(sys.argv) > 3 else 7795
sys.path.insert(0, str(golem / "scripts"))
import golem_common  # noqa: E402
import start_llm  # noqa: E402

# od třetího kola má měření vlastní nastavení, takže nezávisí na tom, jaký model má uživatel zrovna zvolený
own = target / "bez/config/golem.toml"
kolo = target / "kolo.json"
cfg = golem_common.load_config(own) if kolo.is_file() and '"nastaveni": "vlastni"' in kolo.read_text(encoding="utf-8") else golem_common.load_config()
cfg["llm"]["main"]["slot_save_path"] = str(target / "kv")
cmd, skipped = start_llm.build_command(cfg, argparse.Namespace(port=port, ctx=None, parallel=None, no_mmproj=False))
assert str(golem / "data") not in " ".join(cmd), "příkaz míří do dat uživatele"
print("PŘÍKAZ:", " ".join(cmd), "\nPŘESKOČENO:", skipped, flush=True)
if "--jen-prikaz" not in sys.argv:
    sys.exit(subprocess.run(cmd).returncode)
