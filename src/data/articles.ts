/**
 * Knowledge base for a hypothetical company, written to show how the help desk
 * tools would work for a real IT team.
 *
 * The company: about 400 employees working in the office and from home, on Microsoft 365.
 * - Email and collaboration: Outlook, Teams, OneDrive, SharePoint, Word, Excel, PowerPoint
 * - Sign-in and security: Microsoft Entra ID single sign-on, MFA with the Authenticator app, Windows Hello
 * - Devices: Windows 11 and Mac laptops managed with Intune (Company Portal), encrypted with BitLocker or FileVault
 * - Network: the GlobalConnect VPN, Corp-WiFi for laptops and Guest-WiFi for everything else
 * - Printing: FollowMe printing, released at any printer with your badge
 *
 * How the IT team works: self-service articles first, a status page for outages,
 * and a ticket for anything else. Security incidents and access requests always go to a person.
 * The company, its policies, web addresses, and the GlobalConnect and FollowMe products are hypothetical.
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
2. Enter the portal address vpn.example.com and click Connect.
3. Sign in with your work email and password, then approve the MFA prompt on your phone.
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
    tags: ["wifi", "wireless", "office", "corp-wifi", "network"],
    body: `Employee laptops should join the Corp-WiFi network automatically.
1. Click the Wi-Fi icon and choose Corp-WiFi.
2. Sign in with your work email and password when asked. Accept the certificate if prompted.
3. Phones and personal devices must use Guest-WiFi instead.
If Corp-WiFi does not appear or rejects your password, forget the network, restart Wi-Fi and try again. Recent password changes can take 15 minutes to reach the wireless system.`,
  },
  {
    id: "wifi-guest",
    title: "Wi-Fi for visitors and personal devices",
    category: "network",
    tags: ["wifi", "guest", "visitor", "personal device", "phone"],
    body: `Visitors and personal phones use the Guest-WiFi network.
1. Join Guest-WiFi.
2. A browser page opens; enter the visitor's email address and accept the terms.
3. Access lasts 24 hours, then the visitor repeats the sign-up.
Guest Wi-Fi reaches the internet only, not internal sites or printers. Reception can also print a daily guest code for workshops.`,
  },
  {
    id: "password-reset",
    title: "Reset or change your password",
    category: "accounts",
    tags: ["password", "reset", "forgot", "expired", "change"],
    body: `Use the self-service portal at password.example.com.
1. Choose "Forgot password" and enter your work email.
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
2. If you have forgotten the password, reset it at password.example.com, which also unlocks the account.
3. Check old devices, such as a tablet or an old phone, that may still try a former password and keep locking you out.
If the account locks again right after unlocking and you did not cause it, treat it as a possible security issue and contact the help desk.`,
  },
  {
    id: "mfa-setup",
    title: "Set up multi-factor authentication (MFA)",
    category: "accounts",
    tags: ["mfa", "2fa", "authenticator", "two factor", "verification"],
    body: `We use the Authenticator app for MFA.
1. Install the Authenticator app on your phone.
2. On a computer, go to account.example.com > Security info > Add method.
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
2. At account.example.com > Security info, add the new phone as an Authenticator app method.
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
2. Open it, enter your work email and sign in.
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
3. Write one message for coworkers and, if you like, a shorter one for external senders.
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
    body: `We use FollowMe printing: you print to one queue and release the job at any printer.
1. Windows: Settings > Bluetooth & devices > Printers > Add device, choose FollowMe-Print. macOS: install "FollowMe Printing" from Company Portal.
2. Print as usual to FollowMe-Print.
3. At any printer, tap your badge on the reader and choose the job to release.
Jobs are kept for 24 hours. You must be on Corp-WiFi or the VPN.`,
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
Software that is not in Company Portal needs a software request, which goes through license and security review. You do not have admin rights on work laptops.`,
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
Your files are safe in the cloud even while sync is stuck; open them at onedrive.example.com.`,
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

  // ---- More specific problems ----

  {
    id: "outlook-password-prompt",
    title: "Outlook keeps asking for your password",
    category: "email",
    tags: ["outlook", "password prompt", "keeps asking", "credentials", "sign in loop", "email"],
    body: `Outlook asks again and again when it is holding an old sign-in, usually right after a password change.
1. Close Outlook completely, including on your phone.
2. Windows: open Credential Manager > Windows Credentials and remove entries that start with MicrosoftOffice or Outlook. macOS: open Keychain Access and delete the Exchange entries.
3. Reopen Outlook and sign in once with your current password, then approve the MFA prompt.
4. If you changed your password recently, also update it in the Outlook app on your phone.
If the prompt still appears every few minutes, check that your account is not locked and open a ticket.`,
  },
  {
    id: "outlook-not-syncing",
    title: "Outlook not syncing, or emails stuck in the Outbox",
    category: "email",
    tags: ["outlook", "not syncing", "outbox", "not receiving", "not updating", "stuck", "email"],
    body: `If new emails are not arriving, or messages sit in the Outbox:
1. Check the status page for email problems.
2. Look at the bottom of Outlook. "Working offline" means you need to click Send/Receive > Work Offline to turn it off.
3. Open Outlook on the web. If your mail is there, the problem is only in the desktop app.
4. Messages stuck in the Outbox are often too large: attachments over 25 MB will not send. Delete the attachment and share a OneDrive link instead.
5. Quit Outlook and reopen it, or restart your computer.
If Outlook on the web is also missing mail, open a ticket.`,
  },
  {
    id: "outlook-search",
    title: "Outlook search is not finding emails",
    category: "email",
    tags: ["outlook", "search", "cannot find", "missing emails", "index", "email"],
    body: `1. Check the search scope at the top of the results: choose All Mailboxes instead of Current Folder.
2. Older mail may be in your Online Archive; search there as well.
3. Windows: go to File > Options > Search > Indexing Options and click Advanced > Rebuild. Rebuilding takes a few hours; Outlook keeps working meanwhile.
4. macOS: quit Outlook, then reopen it to start a fresh index.
Outlook on the web searches the server directly, so use it while the index rebuilds.`,
  },
  {
    id: "email-junk",
    title: "Emails going to Junk, or messages blocked as spam",
    category: "email",
    tags: ["junk", "spam folder", "blocked sender", "safe sender", "filtered", "email"],
    body: `1. Check the Junk Email folder. Right-click a wrongly filtered message and choose Mark as not junk.
2. To always allow a sender, go to Settings > Mail > Junk email and add their address to Safe senders.
3. Messages held as spam by the company filter arrive in a weekly quarantine digest email; click Release on the ones you need.
4. If an external partner cannot reach you at all, ask them for the bounce message they received and include it in a ticket.
Never move a message out of Junk if it asks for your password or payment details; report it as phishing instead.`,
  },
  {
    id: "send-large-file",
    title: "Send a file that is too large for email",
    category: "email",
    tags: ["large file", "attachment too large", "send file", "video", "client", "external", "share link", "onedrive"],
    body: `Email attachments are limited to 25 MB. For anything larger, share a link from OneDrive instead.
1. Save the file to OneDrive.
2. Right-click it and choose Share.
3. Choose who can open it: people in the company, or specific people for someone outside.
4. Copy the link into your email.
Links to external people expire after 30 days. Do not use personal file-sharing services for work files.`,
  },
  {
    id: "wifi-drops",
    title: "Wi-Fi keeps disconnecting, dropping or running slow",
    category: "network",
    tags: ["wifi", "wifi disconnecting", "wifi drops", "slow wifi", "weak signal", "corp-wifi"],
    body: `1. Check the status page for Wi-Fi problems on your floor.
2. Make sure you are on Corp-WiFi, not Guest-WiFi, which is slower.
3. Turn Wi-Fi off and on, or forget Corp-WiFi and join it again.
4. Move closer to an access point; meeting rooms with thick walls often have weak signal.
5. Install pending updates, which include Wi-Fi driver fixes.
6. At a desk with a dock, plug in the network cable for a faster, steadier connection.
If it only happens in one spot, report the room or desk number so the network team can check coverage.`,
  },
  {
    id: "mfa-no-prompt",
    title: "MFA prompt not arriving on your phone",
    category: "accounts",
    tags: ["mfa", "prompt not arriving", "no notification", "authenticator", "code", "2fa"],
    body: `1. Open the Authenticator app yourself; pending prompts often show there even when the notification does not.
2. Check that notifications are allowed for Authenticator in your phone's settings.
3. Make sure the phone has a data or Wi-Fi connection, and its date and time are set automatically.
4. On the sign-in page, choose "I can't use my Authenticator app right now" and use the 6-digit code shown in the app instead.
If you never asked to sign in but a prompt appears, deny it and contact the help desk: someone may have your password.`,
  },
  {
    id: "bitlocker-recovery",
    title: "Laptop asks for a BitLocker recovery key",
    category: "devices",
    tags: ["bitlocker", "recovery key", "blue screen", "encryption", "startup", "locked laptop"],
    body: `Windows asks for the recovery key after some updates, hardware changes or a firmware update. Your files are safe.
1. On your phone or another computer, go to account.example.com > Devices.
2. Find your laptop by name and choose View BitLocker keys.
3. Match the Key ID shown on the laptop screen and type the 48-digit key.
4. Once Windows starts, restart once more; it should not ask again.
If no key is listed or the screen keeps returning, open a ticket from another device and include the Key ID.`,
  },
  {
    id: "laptop-battery",
    title: "Laptop will not turn on or charge",
    category: "devices",
    tags: ["battery", "not charging", "will not turn on", "dead", "power", "charger"],
    body: `1. Plug in the original charger and leave it for 15 minutes before trying again.
2. Check the charging light on the laptop. Try another wall socket, or a different charger from the IT vending locker.
3. Hold the power button for 20 seconds to force a full shutdown, then press it again.
4. If you use a dock, connect the charger directly to the laptop.
5. If the battery drains very fast or the laptop feels swollen, stop using it and open a ticket.
A laptop that still will not start needs a hardware check; a loaner is available from the IT bar.`,
  },
  {
    id: "teams-screen-share",
    title: "Cannot share your screen in Teams",
    category: "software",
    tags: ["teams", "share screen", "screen sharing", "present", "black screen"],
    body: `1. In the meeting, click Share and pick a single window instead of the whole desktop.
2. macOS: go to System Settings > Privacy & Security > Screen & System Audio Recording and turn on Teams, then quit and reopen Teams.
3. If others see a black screen, close and reopen the app you are sharing, or share your whole desktop instead.
4. In large meetings, the organizer may have limited sharing to presenters; ask them to make you a presenter.
5. Quit Teams fully and reopen it.`,
  },
  {
    id: "teams-camera",
    title: "Camera not working in Teams",
    category: "software",
    tags: ["teams", "camera", "webcam", "video", "black video"],
    body: `1. Check the laptop's camera shutter or privacy slider is open, and any camera key on the keyboard is not off.
2. In Teams, go to Settings > Devices and choose the right camera.
3. Close other apps that might be using the camera, such as Zoom or the Camera app.
4. Windows: Settings > Privacy & security > Camera, allow access for Teams. macOS: System Settings > Privacy & Security > Camera > enable Teams.
5. With a dock or monitor camera, unplug and replug the dock.
If no app can find the camera, it may need a hardware check.`,
  },
  {
    id: "teams-not-loading",
    title: "Teams will not open, or messages are not loading",
    category: "software",
    tags: ["teams", "not loading", "white screen", "crashing", "messages missing", "chat"],
    body: `1. Check the status page, then try Teams on the web at teams.example.com. If it works there, the problem is in the app.
2. Quit Teams fully: right-click its icon in the taskbar or menu bar and choose Quit.
3. Clear the Teams cache. Windows: Settings > Apps > Microsoft Teams > Advanced options > Reset. macOS: delete the folder ~/Library/Group Containers/UBF8T346G9.com.microsoft.teams.
4. Reopen Teams and sign in again.
Your chats and files are stored online, so clearing the cache does not delete them.`,
  },
  {
    id: "office-activation",
    title: "Word, Excel or PowerPoint says unlicensed or read-only",
    category: "software",
    tags: ["office", "unlicensed", "activation", "read-only", "word", "excel", "powerpoint"],
    body: `1. In any Office app, go to File > Account and check you are signed in with your work email, not a personal account.
2. If a personal account is listed, sign out of it, then sign in with your work account.
3. Close all Office apps and reopen one.
4. If it still says unlicensed, uninstall Office and reinstall it from Company Portal.
Office licenses come with your account; you do not need to buy or enter a product key.`,
  },
  {
    id: "meeting-room-booking",
    title: "Book a meeting room or use its screen",
    category: "devices",
    tags: ["meeting room", "book room", "room finder", "conference room", "room display"],
    body: `1. In Outlook, create a meeting and click Room Finder (or Browse rooms) to see free rooms with their size and equipment.
2. Add the room like a guest; it accepts automatically if it is free.
3. In the room, the Teams panel by the door shows your meeting; tap Join to start it on the room screen.
4. To show your laptop without a meeting, plug the HDMI or USB-C cable on the table into your laptop.
Rooms you have booked but do not check in to within 15 minutes are released for others.`,
  },

  // ---- The company's Microsoft 365 and device management tools ----

  {
    id: "sharepoint-sync",
    title: "Open or sync a SharePoint team site",
    category: "software",
    tags: ["sharepoint", "team site", "shared files", "team files", "sync library", "document library", "file explorer", "finder"],
    body: `Each team keeps its shared files on a SharePoint site, which is also the Files tab in that team's Teams channel.
1. Open the site from Teams (Files tab > Open in SharePoint) or from sharepoint.example.com.
2. To work on the files from File Explorer or Finder, click Sync in the document library's toolbar. The library appears under your company name next to OneDrive.
3. Use Add shortcut to My files instead of Sync if you only need a few folders; it is faster and uses less disk space.
If a site says you do not have access, ask the site owner, or the help desk will route the request for approval.`,
  },
  {
    id: "file-restore",
    title: "Restore a deleted or overwritten file in OneDrive or SharePoint",
    category: "software",
    tags: ["restore", "deleted file", "recycle bin", "version history", "previous version", "old version back", "overwritten", "overwrote", "recover file"],
    body: `Deleted files are kept for 93 days, and every save keeps an earlier version.
1. Deleted file: open OneDrive or the SharePoint site in a browser, choose Recycle bin, select the file and click Restore.
2. Overwritten or wrongly edited file: right-click the file > Version history, then Restore the version you want.
3. A whole folder changed by mistake: in OneDrive settings, choose Restore your OneDrive and pick a date and time before the change.
If the file was on your laptop only and never in OneDrive, it cannot be recovered this way; open a ticket quickly.`,
  },
  {
    id: "device-compliance",
    title: "Device not compliant, or access blocked on your laptop or phone",
    category: "devices",
    tags: ["not compliant", "compliance", "device requirements", "does not meet requirements", "email blocked", "intune", "company portal", "access blocked", "conditional access"],
    body: `Email, Teams and internal sites only open on devices that meet the security rules: encrypted, up to date, and with a screen lock.
1. Open Company Portal > Devices, choose this device and click Check status.
2. Fix each item it lists, such as installing updates, turning on encryption or setting a screen lock.
3. Click Check status again; access returns within about 15 minutes.
4. Phones: update the operating system and keep the Company Portal app installed.
Personal laptops cannot be made compliant; use Outlook and Teams on the web from them instead.`,
  },
  {
    id: "new-laptop-setup",
    title: "Set up a new or replacement laptop",
    category: "devices",
    tags: ["new laptop", "replacement laptop", "autopilot", "first sign in", "enrollment", "setup"],
    body: `New laptops come straight from the supplier and set themselves up when you sign in.
1. Connect to Wi-Fi or a network cable, and keep the laptop plugged in.
2. Sign in with your work email and approve the MFA prompt.
3. Wait while the company apps and settings install; this takes 30 to 60 minutes. Do not restart it yourself.
4. Sign in to OneDrive; your Desktop and Documents come back automatically if they were backed up.
5. Return the old laptop to the IT bar within two weeks.
If setup stops with an error code, take a photo of the screen and open a ticket from another device.`,
  },
  {
    id: "windows-hello",
    title: "Windows Hello PIN, face or fingerprint sign-in",
    category: "accounts",
    tags: ["windows hello", "pin", "fingerprint", "face recognition", "forgot pin", "sign in to laptop"],
    body: `Windows Hello lets you sign in to your laptop with a PIN, your face or your fingerprint.
1. Go to Settings > Accounts > Sign-in options.
2. Choose PIN, Facial recognition or Fingerprint and follow the steps. A PIN is required first.
3. Forgot your PIN: on the sign-in screen, click I forgot my PIN, approve the MFA prompt and choose a new one.
4. If face sign-in stops working, clean the camera and choose Improve recognition.
Your PIN only works on this laptop, so it is safe to keep it short and simple to remember.`,
  },
  {
    id: "sso-my-apps",
    title: "Find and sign in to company apps with single sign-on",
    category: "accounts",
    tags: ["single sign-on", "sso", "my apps", "company apps", "app portal", "web apps"],
    body: `Most work apps use single sign-on: you sign in with your work email and MFA, not a separate account.
1. Go to myapps.example.com to see every app you have, and click one to open it already signed in.
2. On an app's own sign-in page, choose Sign in with Microsoft or Continue with SSO, not a username box.
3. If an app asks you to create an account, stop and use My Apps instead.
An app missing from My Apps means you do not have it yet; that is an access request, which the help desk routes for approval.`,
  },
  {
    id: "filevault-recovery",
    title: "Mac asks for a FileVault recovery key or will not unlock",
    category: "devices",
    tags: ["filevault", "mac", "macos", "recovery key", "encryption", "locked mac"],
    body: `Company Macs are encrypted with FileVault. Your files are safe.
1. On the unlock screen, click the question mark and choose to use your recovery key.
2. On your phone or another computer, open Company Portal (portal.example.com) > Devices, choose the Mac and click Get recovery key.
3. Type the key exactly, including the dashes.
4. After you sign in, the Mac creates a new key automatically.
If no key is shown, open a ticket from another device with the Mac's serial number.`,
  },
  {
    id: "outlook-signature",
    title: "Add the company email signature in Outlook",
    category: "email",
    tags: ["signature", "email signature", "outlook", "logo", "contact details"],
    body: `The company signature has your name, job title and phone number in a standard layout.
1. Copy the template from the Brand page on the intranet and fill in your details.
2. Outlook for Windows and Mac: Settings > Accounts > Signatures, paste it and set it as the default for new messages and replies.
3. Outlook on the web: Settings > Mail > Compose and reply.
4. Outlook on your phone: Settings > Signature, using text only.
Do not add images other than the logo in the template; they are blocked by many external mail systems.`,
  },
  {
    id: "teams-recording",
    title: "Record a Teams meeting and find the recording",
    category: "software",
    tags: ["teams", "record meeting", "recording", "transcript", "meeting recording", "recap"],
    body: `1. In the meeting, click More > Record and transcribe > Start recording. Everyone sees a notice that it is being recorded.
2. Only the organizer and presenters can record; ask the organizer if the option is missing.
3. After the meeting, the recording and transcript appear in the meeting chat and in Recap.
4. Recordings are saved to the organizer's OneDrive, or to the channel's SharePoint site for channel meetings.
Recordings are deleted after 120 days. Download any you must keep.`,
  },
  {
    id: "teams-external",
    title: "Meet or chat with people outside the company in Teams",
    category: "software",
    tags: ["teams", "external", "outside company", "guest", "partner", "vendor"],
    body: `1. Meetings: invite their email address. They join from the link in a browser or their own Teams and wait in the lobby until you admit them.
2. Chat: search for their full email address in Teams; this works with other organizations that use Teams.
3. Shared files: add them as a guest to a team only when you work together for weeks; guests can see that team's channels and files.
4. Remove guests when the project ends.
Do not share confidential files in external chats; use a OneDrive link with specific people instead.`,
  },
  {
    id: "onedrive-backup",
    title: "Back up your Desktop and Documents to OneDrive",
    category: "software",
    tags: ["backup", "onedrive", "desktop", "documents", "known folders", "move files"],
    body: `Your Desktop, Documents and Pictures folders are backed up to OneDrive automatically on company laptops.
1. Check it: click the OneDrive cloud icon > Settings > Sync and back up > Manage back up. All three folders should be on.
2. Save work files in those folders or in OneDrive, not in other folders on the C: drive.
3. On a new laptop, sign in to OneDrive and the backed-up folders return by themselves.
Files in Downloads are not backed up. Move anything you need out of it.`,
  },
  {
    id: "edge-work-profile",
    title: "Use your work profile in Microsoft Edge and sync bookmarks",
    category: "software",
    tags: ["edge", "browser", "bookmarks", "favorites", "work profile", "sync bookmarks"],
    body: `Microsoft Edge is the supported browser, and your work profile keeps work sign-ins separate from personal browsing.
1. Click the profile picture at the top left of Edge and sign in with your work email.
2. Turn on sync so your favorites, history and saved settings follow you to other laptops.
3. Use a separate personal profile for personal accounts.
4. To bring bookmarks from Chrome, go to Settings > Profiles > Import browser data.
Internal sites and single sign-on work best in the work profile.`,
  },
];
