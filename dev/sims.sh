# tous les adversaires en parallèle. bash dev/sims.sh [duels] [adresse]
cd "$(dirname "$0")/.."; S=$(mktemp -d); i=0; for k in noa,idris,milo tarek,luca,yanis sven,kofi,dario jun,yanis2,titan; do i=$((i+1)); (timeout 115 node dev/sim.js $k ${1:-3} ${2:-.6} > $S/$i 2>&1) & done; wait; cat $S/*
