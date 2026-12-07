# Fieldwork Viewer

A standalone Electron app for opening local files. Use Open file or open
a supported .fieldpack from the operating system. Ordinary images, text
and supported audio and video open locally. Image controls include zoom,
rotation and reset. Video compatibility depends on codecs.

Supported .fieldpack files carry a signed licence and a wrapped content
key. The app verifies the file offline with its bundled trust key and
opens it only with the matching OS-protected private key. Earlier packages
that require a server are unsupported. This viewer implements Fieldwork's
file format. It does not open Microsoft Purview-protected files or provide
Purview administration, policy management, or auditing.

Run npm ci and npm start with Node.js 22 or later. Run npm run build for
the current platform. Use a trust key appropriate to the files you issue.

For a protected file on another computer, click Export public key in that
installation and provide the resulting text file to the issuer. The issuer
must issue an offline package for this key and sign it with a key trusted by
this viewer build. For the local Fieldwork demo, select Fieldwork Viewer in
Device and licence settings and choose the exported public key file before
downloading. Keep issuing from the portal whose public verification key
matches trusted-issuer.pem. A newly created portal generates a different
issuer key. The viewer verifies the downloaded file offline.
