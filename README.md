# Word Flasher

A free, no-dependency, one-word-at-a-time sign for your phone.

**[Open Word Flasher](https://mathewda.github.io/word-flasher/)**

On iPhone: open the link in Safari, then choose **Share → Add to Home Screen**, enable **Open as Web App** if shown, and tap **Add**. Open the installed app online once before going offline. Use the microphone on the iPhone keyboard to dictate.

In automatic mode, tap the display or the corner ellipsis to reveal controls. In manual mode, tap the word to advance and use the ellipsis for controls. Arrow keys also step on a desktop keyboard.

The app makes no network requests with your message. Your last message and preferences are kept in browser local storage. Keyboard dictation is provided by your device. Wake lock is best effort and depends on browser and device policies. Browser storage may be cleared by the OS or user.

## Development

Serve `docs/` over localhost (for example, `python -m http.server 8000 --directory docs`). GitHub Pages publishes `main:/docs` as static files. There is no build step. Increment `RELEASE` in `docs/sw.js` when changing a cached asset. An update installs a complete new shell; reopen or reload the app after it activates.
