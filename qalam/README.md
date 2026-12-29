# قلم الآلة

A 90-minute live game for the Cultural and Creativity Club's evening: the whole hall against the machine. Built by the Computer Club.
Static pages. No build step, no accounts, no server of ours.

| Page | Who opens it |
| --- | --- |
| `index.html` | everyone, by scanning the QR code (phone) |
| `control.html` | the operator, on the laptop connected to the projector |
| `stage.html` | opened from the control panel, shown on the projector |

**Try it:** open `control.html`, press "افتح الشاشة الكبيرة", then "البروفة والإعدادات" and "أدخل 40 وهميًا". Press the big blue button to move.

**The evening's texts are never published.** `js/content.js` is demo content only. Real texts are typed in the control panel, stay on that laptop, and can be saved to a file from there.

**How phones reach the laptop:** MQTT over two free public relays at the same time (EMQX and HiveMQ). Messages from the laptop are signed, and the QR code carries the key's fingerprint, so nobody can fake a question. Phones send a pen name and answers, never a real name. The relays are free services with no guarantee: test in the hall, on its Wi-Fi, before the evening.

`node test.js` checks the rules. Fonts: IBM Plex Sans Arabic, Zain, Handjet (SIL OFL, `fonts/OFL.txt`). QR code: qrcode-generator by Kazuhiko Arase (MIT).
