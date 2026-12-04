/**
 * Knowledge base for the fictional company "Brightline".
 * Every article, product name and policy here is made up for the demo.
 */
export interface Article {
  id: string;
  title: string;
  category: "network" | "accounts" | "email" | "printing" | "devices" | "software" | "security";
  tags: string[];
  body: string;
}

export const ARTICLES: Article[] = [
  {
    id: "vpn-connect",
    title: "Connect to the company VPN",
    category: "network",
    tags: ["vpn", "remote", "globalconnect", "work from home"],
    body: `Use the GlobalConnect client to reach internal sites from outside the office.
1. Open GlobalConnect from the system tray (Windows) or menu bar (macOS).
2. Enter the portal address vpn.brightline.example and click Connect.
3. Sign in with your Brightline email and password, then approve the MFA prompt on your phone.
4. When the shield icon turns green you are connected.
If GlobalConnect is not installed, install it from Company Portal. You do not need the VPN in the office or for email, Teams or OneDrive.`,
  },
  {
    id: "vpn-troubleshoot",
    title: "VPN keeps disconnecting or will not connect",
    category: "network",
    tags: ["vpn", "disconnect", "drops", "globalconnect", "timeout"],
    body: `If the VPN drops every few minutes or hangs on "Connecting":
1. Check the status page first; known gateway problems are posted there.
2. Make sure your home internet works without the VPN.
3. In GlobalConnect, choose Settings > Gateway and switch from Auto to the gateway nearest you.
4. Quit GlobalConnect completely and reopen it, or restart your computer.
5. On hotel or airport Wi-Fi, accept the captive portal page in a browser before connecting.
If it still fails, note the error code shown in GlobalConnect and open a ticket.`,
  },
  {
    id: "wifi-connect",
    title: "Connect to the office Wi-Fi",
    category: "network",
    tags: ["wifi", "wireless", "office", "brightline-corp", "network"],
    body: `Employee laptops should join the Brightline-Corp network automatically.
1. Click the Wi-Fi icon and choose Brightline-Corp.
2. Sign in with your Brightline email and password when asked. Accept the certificate if prompted.
3. Phones and personal devices must use Brightline-Guest instead.
If Brightline-Corp does not appear or rejects your password, forget the network, restart Wi-Fi and try again. Recent password changes can take 15 minutes to reach the wireless system.`,
  },
  {
    id: "wifi-guest",
    title: "Wi-Fi for visitors and personal devices",
    category: "network",
    tags: ["wifi", "guest", "visitor", "personal device", "phone"],
    body: `Visitors and personal phones use the Brightline-Guest network.
1. Join Brightline-Guest.
2. A browser page opens; enter the visitor's email address and accept the terms.
3. Access lasts 24 hours, then the visitor repeats the sign-up.
Guest Wi-Fi reaches the internet only, not internal sites or printers. Reception can also print a daily guest code for workshops.`,
  },
  {
    id: "password-reset",
    title: "Reset or change your password",
    category: "accounts",
    tags: ["password", "reset", "forgot", "expired", "change"],
    body: `Use the self-service portal at password.brightline.example.
1. Choose "Forgot password" and enter your Brightline email.
2. Approve the MFA prompt or enter the code sent to your recovery phone.
3. Choose a new password of at least 14 characters that you have not used before.
4. On your laptop, lock and unlock the screen with the new password so it syncs.
Passwords expire every 180 days; you get email reminders 14 days ahead. Update the password on your phone's mail app afterward.`,
  },
  {
    id: "account-locked",
    title: "Account locked after too many sign-in attempts",
    category: "accounts",
    tags: ["locked", "lockout", "sign in", "attempts", "account"],
    body: `Your account locks for 30 minutes after 10 failed sign-in attempts.
1. Wait 30 minutes; the lock clears by itself.
2. If you have forgotten the password, reset it at password.brightline.example, which also unlocks the account.
3. Check old devices, such as a tablet or an old phone, that may still try a former password and keep locking you out.
If the account locks again right after unlocking and you did not cause it, treat it as a possible security issue and contact the help desk.`,
  },
  {
    id: "mfa-setup",
    title: "Set up multi-factor authentication (MFA)",
    category: "accounts",
    tags: ["mfa", "2fa", "authenticator", "two factor", "verification"],
    body: `Brightline uses the Authenticator app for MFA.
1. Install the Authenticator app on your phone.
2. On a computer, go to account.brightline.example > Security info > Add method.
3. Choose Authenticator app and scan the QR code with the app.
4. Approve the test notification.
Add a phone number as a backup method in the same page so you can still sign in if you lose the app.`,
  },
  {
    id: "mfa-new-phone",
    title: "Move MFA to a new phone",
    category: "accounts",
    tags: ["mfa", "new phone", "authenticator", "replace phone", "2fa"],
    body: `Before you wipe or trade in your old phone:
1. Install the Authenticator app on the new phone.
2. At account.brightline.example > Security info, add the new phone as an Authenticator app method.
3. Approve the test prompt on the new phone, then delete the old method.
If the old phone is already gone and you have no backup method, the help desk must verify your identity before resetting MFA.`,
  },
  {
    id: "email-phone-setup",
    title: "Set up work email on your phone",
    category: "email",
    tags: ["email", "phone", "mobile", "outlook app", "iphone", "android"],
    body: `Work email on phones is only supported in the Outlook mobile app.
1. Install Outlook from the App Store or Google Play.
2. Open it, enter your Brightline email and sign in.
3. Approve the MFA prompt and accept the device protection policy.
The built-in iOS Mail and Gmail apps are blocked for work accounts. If Outlook says your device is not compliant, update the phone's operating system and set a screen lock.`,
  },
  {
    id: "email-shared-mailbox",
    title: "Open a shared mailbox in Outlook",
    category: "email",
    tags: ["shared mailbox", "outlook", "email", "team inbox"],
    body: `Once you have been added to a shared mailbox, it appears in Outlook automatically within about an hour.
1. Restart Outlook if it has not appeared.
2. In Outlook on the web, right-click Folders > Add shared folder and type the mailbox name.
3. To send as the shared mailbox, show the From field in a new message and pick the mailbox.
Being added to a shared mailbox needs approval from the mailbox owner; that is handled by the help desk, not this article.`,
  },
  {
    id: "email-out-of-office",
    title: "Turn on an out-of-office reply",
    category: "email",
    tags: ["out of office", "automatic reply", "vacation", "email", "outlook"],
    body: `1. In Outlook, go to File > Automatic Replies (Windows) or Tools > Automatic Replies (macOS). In Outlook on the web: Settings > Mail > Automatic replies.
2. Turn on automatic replies and set a start and end time.
3. Write one message for people inside Brightline and, if you like, a shorter one for external senders.
Replies stop automatically at the end time.`,
  },
  {
    id: "email-quota",
    title: "Mailbox is full",
    category: "email",
    tags: ["mailbox full", "quota", "storage", "email", "archive"],
    body: `Each mailbox holds 50 GB. When it is nearly full, Outlook warns you and may stop sending.
1. Empty Deleted Items and Junk Email.
2. Search for messages larger than 10 MB and delete or save attachments to OneDrive.
3. Turn on the Online Archive: right-click your mailbox > Archive settings. Items older than two years move there automatically.
Mailbox size increases are not available.`,
  },
  {
    id: "printer-add",
    title: "Add an office printer",
    category: "printing",
    tags: ["printer", "add printer", "print", "install printer", "followme"],
    body: `Brightline uses FollowMe printing: you print to one queue and release the job at any printer.
1. Windows: Settings > Bluetooth & devices > Printers > Add device, choose FollowMe-Print. macOS: install "FollowMe Printing" from Company Portal.
2. Print as usual to FollowMe-Print.
3. At any printer, tap your badge on the reader and choose the job to release.
Jobs are kept for 24 hours. You must be on Brightline-Corp Wi-Fi or the VPN.`,
  },
  {
    id: "printer-troubleshoot",
    title: "Printer is offline, jammed, or not printing",
    category: "printing",
    tags: ["printer", "offline", "jam", "not printing", "paper", "toner"],
    body: `1. Check the status page for printer outages on your floor.
2. Make sure you released the job by tapping your badge at the printer.
3. For a paper jam, follow the animation on the printer screen; open only the doors it shows.
4. If the job never arrives, remove FollowMe-Print and add it again.
5. Low toner or broken hardware: report it with the printer name on its front label.
You can release the same job at a different printer while one is broken.`,
  },
  {
    id: "scan-to-email",
    title: "Scan a document to email",
    category: "printing",
    tags: ["scan", "scanner", "scan to email", "pdf", "printer"],
    body: `1. Tap your badge at any office printer.
2. Choose Scan to Me. The scan is emailed to you as a PDF.
3. Place pages face up in the top feeder or face down on the glass, then press Start.
Scans larger than 25 MB are saved to your OneDrive Scans folder instead, with a link sent by email.`,
  },
  {
    id: "laptop-slow",
    title: "Laptop is slow or freezing",
    category: "devices",
    tags: ["slow", "freezing", "performance", "laptop", "lag", "hang"],
    body: `1. Restart. Laptops that have not restarted in a week are the most common cause.
2. Install pending updates (see the article on operating system updates).
3. Close browser tabs and apps you are not using; check Task Manager or Activity Monitor for anything using lots of memory.
4. Make sure at least 15 GB of disk space is free.
5. Keep the laptop plugged in during video calls.
If it is still slow after these steps, open a ticket with the laptop's asset tag; it may need a hardware check.`,
  },
  {
    id: "software-install",
    title: "Install approved software",
    category: "software",
    tags: ["install", "software", "company portal", "app", "program"],
    body: `Approved apps are self-service in Company Portal.
1. Open Company Portal from the Start menu or Applications.
2. Search for the app and click Install.
3. Installs finish in the background; you may be asked to restart.
Software that is not in Company Portal needs a software request, which goes through license and security review. You do not have admin rights on Brightline laptops.`,
  },
  {
    id: "os-updates",
    title: "Install operating system updates",
    category: "devices",
    tags: ["updates", "windows update", "macos update", "patch", "restart"],
    body: `Security updates install automatically, and you are asked to restart within 3 days.
1. Windows: Settings > Windows Update > Check for updates. macOS: System Settings > General > Software Update.
2. Save your work and restart when prompted.
3. After the deadline, the laptop restarts on its own outside working hours.
Laptops more than 30 days behind on updates lose access to email and internal sites until they are updated.`,
  },
  {
    id: "teams-audio",
    title: "No sound or microphone in Teams calls",
    category: "software",
    tags: ["teams", "audio", "microphone", "sound", "headset", "call", "speaker"],
    body: `1. In Teams, click your profile picture > Settings > Devices and pick the right speaker and microphone.
2. Use Make a test call to check them.
3. Unplug and replug the headset, or turn Bluetooth off and on.
4. Windows: check the microphone privacy setting allows Teams. macOS: System Settings > Privacy & Security > Microphone > enable Teams.
5. Quit Teams fully and reopen it.`,
  },
  {
    id: "monitor-dock",
    title: "External monitor not detected through the dock",
    category: "devices",
    tags: ["monitor", "display", "dock", "docking station", "screen", "external"],
    body: `1. Unplug the dock's cable from the laptop, wait 10 seconds and plug it back in.
2. Check the monitor is on and set to the right input (HDMI or DisplayPort).
3. Windows: press Windows+P and choose Extend. macOS: System Settings > Displays.
4. Restart the laptop with the dock connected.
5. Try the monitor cable in a different port on the dock.
Hot-desk docks are labelled with a number; report a broken dock with that number.`,
  },
  {
    id: "onedrive-sync",
    title: "OneDrive files are not syncing",
    category: "software",
    tags: ["onedrive", "sync", "files", "cloud", "upload"],
    body: `1. Click the OneDrive cloud icon to see the error, if any.
2. Make sure you are signed in and that sync is not paused.
3. File names cannot contain characters such as * : < > ? and paths must be under 400 characters.
4. Files over 250 GB cannot sync.
5. Quit OneDrive and reopen it.
Your files are safe in the cloud even while sync is stuck; open them at onedrive.brightline.example.`,
  },
  {
    id: "browser-site",
    title: "Internal website will not load",
    category: "network",
    tags: ["browser", "website", "intranet", "cache", "chrome", "edge", "page not loading"],
    body: `1. Internal sites need the office network or the VPN.
2. Try a private window; if it works there, clear your browser cache and cookies.
3. Use Edge or Chrome; other browsers are not supported for internal sites.
4. Check the status page for outages.
If the site shows "access denied", you may not have permission to it, which needs a request rather than troubleshooting.`,
  },
  {
    id: "hardware-replacement",
    title: "Broken laptop, keyboard, or other hardware",
    category: "devices",
    tags: ["broken", "hardware", "replacement", "damaged", "keyboard", "mouse", "charger", "screen cracked"],
    body: `Small accessories such as mice, keyboards, chargers and headsets are free from the IT vending locker on each floor; tap your badge to take one.
For a broken laptop, such as a cracked screen, dead battery or liquid damage, open a ticket with the asset tag. Back up anything not already in OneDrive. A loaner is available the same day from the IT bar.`,
  },
  {
    id: "phishing-report",
    title: "Report a phishing or suspicious email",
    category: "security",
    tags: ["phishing", "suspicious email", "spam", "report", "scam"],
    body: `If an email looks suspicious and you have not clicked anything:
1. Do not click links, open attachments or reply.
2. In Outlook, click Report > Report phishing. The message is removed and sent to the security team.
That is all you need to do. If you already clicked a link, opened an attachment or entered your password, this is a security incident: contact the help desk right away instead.`,
  },
  {
    id: "calendar-sharing",
    title: "Share your Outlook calendar",
    category: "email",
    tags: ["calendar", "share calendar", "outlook", "delegate", "schedule"],
    body: `1. In Outlook, open Calendar and click Share > choose your calendar.
2. Enter the person's name and choose what they can see: free/busy only, titles and locations, all details, or edit.
3. They get an email to add your calendar.
Choose "Can edit" for an assistant who manages your meetings.`,
  },
];
