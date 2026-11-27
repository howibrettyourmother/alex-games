set -e
cd /workspace/toots/game-build
rm -rf stage && mkdir stage && cp -r img a v m f manifest.json stage/ && python3 src/build.py /workspace/toots/game-build/stage ${1:-a}
G=/workspace/toots-work/alex-games/toots/game; rm -rf $G && cp -r stage $G && mkdir -p $G/src && cp src/* lines.json $G/src/
