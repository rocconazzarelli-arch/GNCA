#!/bin/bash
# Trains one "regenerating" model for each new emoji, one after the other (3000 iterations each).
cd "$(dirname "$0")"
for n in fish; do
  [ -f runs/emoji/$n/done ] && continue
  echo "=== $n $(date +%H:%M) ==="
  python3 -u train.py --mode regenerating --target targets/$n.png --iters 3000 --out runs/emoji/$n > runs_emoji_$n.log 2>&1 \
    && touch runs/emoji/$n/done && tail -2 runs_emoji_$n.log
done
echo "=== all done $(date +%H:%M) ==="
