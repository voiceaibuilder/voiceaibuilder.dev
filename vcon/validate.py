# pip install vcon   then: python3 validate.py call.vcon.json
import sys
from vcon import Vcon

for path in sys.argv[1:]:
    ok, errors = Vcon.build_from_json(open(path).read(), migrate_legacy=False).is_valid()
    print(path, "valid" if ok else errors)
    if not ok:
        sys.exit(1)
