MAD PRIVATE PDF WEB SERVICE

This is a Node.js + Express Web Service, NOT a Static Site.
The uploaded MAD practical PDF is stored privately and served only after login.

RENDER SETTINGS
Service Type: Web Service
Runtime: Node
Root Directory: the folder containing package.json and server.js
Build Command: npm install
Start Command: npm start

ENVIRONMENT VARIABLES (Render > Environment)
SITE_PASSWORD = 9999
SESSION_SECRET = a unique random string of at least 32 characters
NODE_ENV = production

PROJECT STRUCTURE
package.json
server.js
private/MAD.pdf

Upload the CONTENTS of this project folder into the Render Root Directory.
Do not add an extra nested project folder.
Ensure the PDF path is exactly private/MAD.pdf.
Save environment variables, then deploy.
Open your Render URL and enter 9999.

The PDF endpoint requires an authenticated server-side session.
