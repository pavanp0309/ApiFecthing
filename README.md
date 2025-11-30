Component mounts
   ↓
useEffect runs
   ↓
fetch starts --------------\
                            \
Component unmounts           \
   ↓                          X  AbortController.abort()
Cleanup runs                  /
   ↓                         /
fetch is cancelled ---------/
