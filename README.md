![CC](icons/cc48.png)

# CC Suno Mashup Finder

By **[Cutthroat Carnivore](https://suno.com/@cutthroatcarnivore)**

Find songs that tell a related story. The extension compares the lyrics and musical clues in your public Suno profile with songs from your mutuals. Download a ranked Markdown shortlist and two arrangement plans per match. No Suno credits are spent.

[**Download the extension ZIP**](https://github.com/CutthroatCarnivore/CC-Suno-Mashup-Finder/releases/latest/download/CC-Suno-Mashup-Finder.zip) · [Example report with fictional tracks](EXAMPLE.md)

## Install in Chrome or Brave

1. Extract the ZIP into a folder you plan to keep.
2. Open `chrome://extensions` or `brave://extensions`. Enable Developer mode.
3. Click **Load unpacked** and choose the folder containing `manifest.json`.
4. Refresh Suno. No other CC extension is required.

## Make a listening list

1. On the English desktop site, sign in and open **your profile → Followers**.
2. Click **Find mashups**. Leave the Followers tab open while the list loads. The extension scrolls it automatically, checks the exact follower count, and selects people whose row shows that you follow them.
3. Watch the progress indicator. The extension reads one public profile at a time. Allow several minutes for a large network.
4. Open the downloaded `CC-Suno-Mashups-HANDLE-YYYY-MM-DD.md` in a Markdown viewer. You can click **Save .md** to download again. Dates use UTC.

**Stop** cancels the current request. If at least one mutual has been processed, click **Save .md** to keep the partial report. The coverage section lists attempted profiles, unreadable pages, and creators without a qualifying pair. An access or rate-limit response stops the scan early. Wait before retrying.

## How the ranking works

**A shared lyrical theme is required.** An exact tempo and key match cannot qualify on its own. The extension uses local word lists covering 22 themes, including heartbreak, betrayal, self-worth, recovery, family, nightlife and digital connection. It strips bracketed performance cues and repeated lines. Each track must have at least three distinct lines, 15 words and two distinct cues for the same theme. Songs without usable lyrics stay out of the ranking.

| Evidence | Possible points |
| --- | ---: |
| Shared theme and strength of supporting words | 42–57 |
| Additional common themes | 0–14 |
| Shared longer words | 0–10 |
| **Lyrical subtotal, capped** | **75** |
| Musical fit including style, textures, tempo, key and duration | **25** |

Scores are a way to sort ideas. The word lists cover English and some Spanish. They can miss metaphor, sarcasm, other languages, and the difference between a confession and a denial. A shared image can still mean very different things. Review the cited cues in context. The report includes short cue words, with no full lyric sheets.

Each song ID is counted once per profile. For each mutual the extension compares every available pair and keeps the highest scoring one. BPM and keys come from style descriptions. Verify pitch, phrasing, meter and vocal overlap by ear or in your DAW.

## Cutthroat Carnivore production plan

Keep your song in Source 1 and the collaborator in Source 2. The report includes the following starting values for both arrangements.

| Setting | First pass |
| --- | --- |
| Weirdness | 40% |
| Style Influence | 95% |
| Audio Influence | 80% |
| Mashup / Inspo | On / Off |
| Voice | Leave unselected |
| Variety / Max Mode | Off or Exact Style / On, where available |
| Target length | 3:00–3:20 |

**V1** opens with A and hands the chorus to B. **V2** gives B the opening and lets A start the chorus. Each plan aims for equal lead time, an exposed hook from both tracks and a two-stage breakdown. Use the Styles block with one version direction and the shared exclusions. If a voice gets buried, try 85% Style Influence and reintroduce that song’s hook without competing backing. Listen to both takes before adjusting again. Settings are creative suggestions and cannot guarantee an equal mix.

The extension writes a plan only. Verify usage rights, artist approvals and source availability before generating or sharing a mashup.

## Scope and privacy

The scan visits all detected mutuals and uses the **initial public song selection** embedded in each profile page. Older songs, private songs, tracks without readable metadata and songs loaded by additional scrolling may be absent. Abbreviated follower counts and changes to Suno’s page layout can prevent a scan.

The extension runs only on https://suno.com/. It reads the visible follower list and requests public profile pages without credentials. It does not change follows, send messages, retrieve audio, upload reports or use external analytics. Reports include handles and links. Review before sharing.

## Development

No build step. Run `node --test test.cjs` with a recent Node.js installation. Test files and the sample report are excluded from the release ZIP. To update, extract a new release over the existing folder, click **Reload** in the extensions manager and refresh Suno.

Independent project by Cutthroat Carnivore. Unaffiliated with Suno.
