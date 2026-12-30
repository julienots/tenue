S=$(mktemp -d); cd "$(dirname "$0")/.."; N=${1:-12}
for i in ${3:-0 1 2 3}; do (timeout 110 node dev/lab.js a "audit($i,$N)" > $S/a$i.txt 2>&1) & done; wait
cat $S/a?.txt | grep -v '"ms"' | sort | uniq | head -${2:-70}
