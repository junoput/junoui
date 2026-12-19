---
'@junoput01/junoui': patch
---

Skip literal DOM event names such as `juno-reveal` in `junoui/testing` class checks. The same text in a class attribute, callback or event payload still gets checked.
