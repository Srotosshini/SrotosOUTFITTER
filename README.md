# Srotos Outfitter

A phone-friendly wardrobe organizer. Photograph your clothes, sort them into sections and sub-sections, swipe pieces together to see outfits, and plan what to wear each day.

## What it does

- **Closet**: eight sections (Tops, Bottoms, Dresses, Outerwear, Shoes, Bags, Jewelry, Accessories), each with its own kinds (sub-sections), such as Dresses › Mini, Corset, Lace & eyelet, Blazer & collared, Knit & long-sleeve, Halter & strappy, Midi & maxi; Tops › … Zip-ups, Base layers, Swim tops; Bottoms › … Ski & snow pants, Base layers, Shapewear, Swim bottoms; Accessories › … Headbands, Clips & claws. On the closet's front page every shelf is split by kind, each under its own small heading: tap a heading to see just that kind. You can add your own kinds from the add form. Search by name, color, brand or season, and sort by newest, most or least worn, color, or A to Z.
- **Photos**: pick or take a photo and the plain background is removed on the device, then the photo is trimmed to the piece and its main color is picked for you. Pieces without a photo are drawn in the color and pattern you choose.
- **Adding fast**: pick several photos at once to add a batch, with one section for all or one each. The add form keeps the basics up front (photo, section, sub-section, color) and folds pattern, seasons, brand, price and notes under **More details**. Names are optional: a blank name becomes something like "Navy jeans". **Add & next** saves and opens a fresh form in the same sub-section.
- **Today**: the closet opens with today's outfit, so you can log it with **I wore it**, pick one, or mix one in a tap. Logging the same piece or outfit twice in a day is blocked.
- **Mix**: one swipeable row per layer (layer, top or dress, bottom, shoes, plus bag and extra if you turn them on). Each row shows the name of the piece in the middle. Lock a row to keep it while **Shuffle** changes the rest. A one-time tip explains swiping and locking, and saving a look you already have points you to the existing outfit. Shuffle prefers combinations whose colors and seasons go together, and picking a dress folds the bottom row away.
- **With me / At home**: the biggest split in the closet. Each piece is either with you (on a trip) or at home. The three tabs at the top of the closet show **With me**, **At home** or **Everything**, and Mix, its shuffle and the **Wearable with me** chip in Outfits follow the same choice. **Pack** opens a grid of every piece: tap what's in your suitcase. One piece can be moved from its own page, and new pieces land where you're looking.
- **Style me**: in the hosted version, a **Style me** button (in Mix, on today's strip, and on each piece as **Ask the stylist**) asks an AI stylist for up to three looks from what's where you are, for an occasion and the weather, with a note if you like. Each look can be worn today, saved, or opened in Mix. Elsewhere these buttons stay hidden.
- **Photo auto-fill**: in the hosted version, a new photo is read by the AI, which fills in the section, type, color, seasons and a name. Anything you've already changed by hand stays as it is. A batch of photos is sorted the same way, one by one.
- **Laundry**: mark a piece **In the wash** from its page. It stays in the closet, dimmed, under an **In the wash** chip, and Shuffle and the stylist skip it until you tap **It's clean** or **All clean**.
- **Jewelry**: its own section, with earrings, necklaces, bracelets, rings and watches, and its own optional row in Mix. On the figure, earrings hang from the ears, necklaces from the neck, and bracelets, watches and rings go on the free hand. Accessories now include gloves (worn on both hands), socks and tights (on both legs, under shoes) and goggles alongside sunglasses, and hats sit on the head. Headbands arch over the crown, claw clips peek out at the side of the head, and bikini tops and bottoms sit at the bust and below the waist.
- **On me**: switch Mix from **Rows** to **On me** to see the outfit on a front-view figure drawn from your measurements (**Settings › My body & figure**). Clothes are fitted to the figure: each piece is sized from its shoulders or waistband, widened row by row to wrap the body, and sleeves are moved out to follow the arms. Anything you leave blank is estimated from the rest. **Save as picture** makes a PNG of the outfit on the figure with its name and the date.
- **Wishlist**: mark a piece as **On my wishlist** when adding it (a shop screenshot works). Wishlist pieces stay out of the closet shelves and Insights, show up under the **Wishlist** chip, and can be tried on your figure with **Try it on** before you buy. **I bought it** moves one into the closet.
- **Filters**: the filter button next to Sort narrows the closet by color, season, or pieces not worn in a month, shown as removable chips above the results.
- **Font style**: **Settings › Font style** switches between Magazine (the default serif), Soft serif, Bubbly and the original Scrapbook lettering.
- **Outfits**: saved looks shown as flat-lays, filtered by occasion or favorites. Log "Wore it today", plan a look for a date, see it on your figure, or reopen it in Mix to edit.
- **Plan**: the next seven days (or any week), with a quick "Surprise me" that favors outfits you haven't worn lately.
- **Insights**: counts by section, a strip of your wardrobe's colors, most-worn pieces, pieces waiting to be worn, and cost per wear when you enter prices.
- **Backup**: export everything, photos included, to a `.json` file and import it again on any device.
- **Safety nets**: most actions show an **Undo**. Closing a form with unsaved changes asks first, and destructive confirmations use a red button. On phones, pull a sheet down by its header to close it.
- **Help**: **Settings › How it works** walks through the app in five short steps.

## Where your data lives

- On a normal web host, the closet is stored in the browser with IndexedDB, so it stays on that phone or computer. Use **Settings › Export a backup** to move it or keep it safe.
- In the hosted version, each person's closet is saved privately to their account, so it is the same on phone and laptop.
- On the password-locked copy (below), each device keeps its own copy in the browser, and once sync is turned on every device that has the password shares one closet.

## Password-locked copy

`docs/` holds a copy of the site for GitHub Pages that opens only with a password. Every file the app needs, including the private photos, starter list and measurements from `mine/`, is packed into `docs/vault.bin` and encrypted with AES-256-GCM, using a key made from the password with PBKDF2-SHA-256 (600,000 rounds, random salt). Nothing readable from `mine/` is ever written to `docs/`. `docs/index.html` asks for the password, decrypts the vault in the browser and starts the app from memory.

- Capitals, spaces and hyphens don't matter when typing the password.
- **Keep this phone unlocked** remembers the key on that phone. **Settings › Password-locked** has **Lock now** and **Lock & erase from this phone** (for a friend's phone). Opening the address with `?lock` at the end also locks it.
- **Style me** and photo auto-fill only work in the hosted version, so they stay hidden here.

### Sync between devices

Until sync is on, each phone or laptop keeps its own closet. **Settings › Turn on sync** shares one closet between every device that opens the site with the password. It's set up once, on one device, with a GitHub key:

1. Open [GitHub's new fine-grained token page](https://github.com/settings/personal-access-tokens/new).
2. Name it, pick the longest expiration, choose **Only select repositories** and pick this repository.
3. Under **Permissions**, add **Contents** with **Read and write**, generate it, and paste it into the site.

How it works (`js/sync.js`):

- The closet and photos are saved on a separate branch, `closet-data`, of this repository, encrypted with the same key as the vault. Pages never builds from that branch, and nothing on it can be read without the password.
- The GitHub key is kept on that branch too, encrypted the same way, so the other devices pick it up after unlocking: nobody has to type it twice. Anyone who knows the password can therefore change the closet and this repository's files, so share the password only with people you trust, and revoke the key on GitHub to stop sync at once.
- Each device still keeps its own copy, so the closet opens fast and works offline. Changes are sent a few seconds after they're made, and other devices fetch them when the page opens, when it comes back into view, and every 30 seconds while it's open. If two devices change the same piece, the later change wins.
- The first time a device that already has its own closet joins, it asks which version to keep for the pieces both have set differently. Pieces that are only on one side are kept either way.
- Starter pieces' photos already come with the site, so only photos you add yourself are uploaded.
- **Turn off sync** stops it on every device. Each keeps the closet it has, and the synced copy stays on the branch.

To rebuild it after changing the app or `mine/` (the password is never stored in the repository):

```bash
OUTFITTER_PASSWORD='your four words' node tools/build-locked-site.mjs
```

While the password stays the same, a rebuild keeps the same salt, so phones that chose to stay unlocked stay unlocked and the synced closet can still be read. Using a new password makes a new vault and a new key: every device asks for the new password, and sync has to be turned on again (Settings offers to replace the synced closet with the one on that device). Old vaults stay in the git history and still open with the old password.

To serve it: **Settings › Pages › Deploy from a branch**, pick the branch and the `/docs` folder.

## Run it

It is a static site with no build step.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 on your computer, or http://YOUR-COMPUTER-IP:8000 on a phone on the same Wi-Fi.

To put it online for free with GitHub Pages: in the repository, open **Settings › Pages**, choose **Deploy from a branch**, pick the branch and the `/ (root)` folder, and save. On your phone, open the address GitHub gives you and use **Add to Home Screen** to get an app icon. It keeps working offline after the first visit.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page structure and the five tabs |
| `styles.css` | Look and layout, phone first, light and dark |
| `js/app.js` | Closet, Mix, Outfits, Plan, Insights, settings |
| `js/body.js` | The figure drawn from measurements, and fitting clothes onto it |
| `js/shapes.js` | Drawn garments for pieces without photos |
| `js/imaging.js` | Background removal, trimming and color picking |
| `js/store.js` | Saving: browser storage, or account storage in the hosted version |
| `js/sync.js` | Sync between devices for the password-locked copy, through an encrypted branch of this repository |
| `sw.js`, `manifest.webmanifest`, `icons/` | Install to home screen and offline use |
| `tools/build-locked-site.mjs`, `tools/locked/gate.html` | Builds the password-locked copy in `docs/` |
| `docs/` | The password-locked copy: unlock page and encrypted vault |

Personal photos and measurements used to pre-fill a closet live in `mine/`, which is git-ignored so they never land in this public repository. Measurements entered in the app are saved with the rest of the closet (in your account or this browser), never in the code.
