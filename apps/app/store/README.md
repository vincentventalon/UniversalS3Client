# App Store screenshots

`screenshots/` holds the images to upload in App Store Connect, in the order of their file names:

| Folder        | Size        | App Store Connect slot                                          |
| ------------- | ----------- | --------------------------------------------------------------- |
| `iphone-6.9/` | 1290 × 2796 | iPhone with Dynamic Island, large display (6.5", 6.7" and 6.9") |
| `ipad-13/`    | 2048 × 2732 | iPad, 13" display                                               |

Both slots are in the Media Manager of the version ("View all sizes in Media Manager"). Every other slot stays
empty, and App Store Connect scales these two sets down for the smaller devices. That includes the slot it marks as
required for iPhone, the medium display (6.1" and 6.3"): left empty, it shows the large set. A screenshot left in a
smaller slot replaces the whole set on those devices; until 26.12.1 the 11" iPad slot held a single old one. A
screenshot removed from a version stays in the asset library of the app.

The text of the listing is in [`../App-Store-Description.md`](../App-Store-Description.md).

## What they show

Each image is a real screen of the app with a caption above it. The screen is not captured on a device: there is no
iOS simulator on the machine that builds this project. `make.py` renders the app's own code with react-native-web in
a headless browser at the size of an iPhone or an iPad, then draws the device frame, the status bar and the caption
around it.

The data is invented. `mock.py` answers the app's S3 requests in place of a provider: a bucket named
`product-assets`, a few folders and files, generated pictures. No request leaves the machine, and the keys on the
"Add Bucket" screen are the example keys of the AWS documentation.

A caption must stay true of the app. Before changing one, check the feature in `src/`.

## Regenerate them

After a change to a screen that appears in them:

```bash
cd apps/app
npx expo export --platform web --output-dir /tmp/us3-web
python3 store/make.py /tmp/us3-web store/screenshots        # both devices
python3 store/make.py /tmp/us3-web store/screenshots iphone-6.9
```

## Images for the website

The marketing site shows the same screens, as a phone alone on a transparent background: five general screens on the
home page, and on each provider page the "Add Bucket" form filled in for that provider (`FORMS` in `site.py` says
which entry, region and fields each page gets).

```bash
python3 store/site.py /tmp/us3-web ../marketing/src/assets/images/app
```

`src/components/usc/AppShot.astro` in the site displays them by file name. When a provider's form changes in the app,
its image changes with the page that describes it.

## Requirements

It needs Python with `playwright` (and its Chromium) and `Pillow`, and the web harness
`src/services/secureStorage.web.ts`, which stands in for the Keychain in a browser. That file is kept out of git on
purpose (`.git/info/exclude`): without it the web build has no storage and the script finds no bucket to open.

Intermediate files go to a `_raw/` folder inside the output folder (ignored by git), or to the folder named by
`SHOTS_TMP`.
