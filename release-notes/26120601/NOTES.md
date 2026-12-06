Faster web pages in the car over the phone's Bluetooth internet: fewer stalls during the PAN's loss bursts.

- DNS cache on the adapter: names the car already looked up are answered at once, and while the Bluetooth link is silent an earlier answer is used instead of an error, so pages keep resolving through a dropout. Lookups retry after 1 s instead of 2.5 s.
- The adapter's send queue towards the phone is shorter, so new requests do not wait behind old uploads.
- With Bluetooth tethering off, an Android phone accepts the adapter's internet request and drops it at once. The adapter asked again every second and restarted its network set-up each time; it now asks every 10 s and keeps the log quiet. Internet comes back within 10 s after tethering is switched on.
- Phone page → Diagnostics → "pan": packet loss and delay to the phone and to the internet, link counters and DNS cache statistics.
- Tip: Bluetooth gives tens of KB/s, so the weight of a page matters. One site loaded a 3.6 MB profile picture on every visit; a small avatar made it usable in the car.
