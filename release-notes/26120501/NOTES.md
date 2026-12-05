Faster web pages in the car over the phone's Bluetooth internet: fewer stalls during the PAN's loss bursts.

- DNS cache on the adapter: names the car already looked up are answered at once, and while the Bluetooth link is silent an earlier answer is used instead of an error, so pages keep resolving through a dropout. Lookups retry after 1 s instead of 2.5 s.
- TCP segment size is clamped to 1360 bytes on the phone link, so HTTPS pages no longer hang on full-size packets lost on the mobile side. The adapter's send queue towards the phone is shorter, so new requests do not wait behind old uploads.
- Phone page → Diagnostics → "pan": packet loss and delay to the phone and to the internet, link counters and DNS cache statistics.
- Tip: Bluetooth gives tens of KB/s (40–70 KB/s measured), so the weight of a page matters. One site loaded a 3.6 MB profile picture on every visit; a small avatar made it usable in the car.
