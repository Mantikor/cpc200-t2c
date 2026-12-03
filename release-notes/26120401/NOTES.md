First release of the Android Auto fork: internet for the car over Bluetooth comes back by itself, resizing the Tesla browser no longer reconnects the phone, reboot from the page works.

- Android Auto: the fixed-resolution picture is stretched to the session and touch is mapped to it; full screen ↔ window only rescales the picture.
- Bluetooth internet (PAN): after any drop the adapter asks the phone again within 1-3 s and re-checks once a minute. Before, the first drop left the car without internet until a power cycle.
- Reboot from the car page and the phone page falls back to a forced reboot when the system hangs.
- Install from file checks the image before sending it and shows the file size.
- Stability fixes in the UI server, the car page and the watchdog; Russian instead of Chinese.
- Online updates now come from this fork (github.com/Mantikor/cpc200-t2c).
