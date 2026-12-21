![CC](icons/cc48.png)

# CC Suno Mashup Finder

By **[Cutthroat Carnivore](https://suno.com/@cutthroatcarnivore)**

Compare your public Suno songs with the public songs of creators who follow you back. Get a Markdown listening list with a top ten, one recommended pairing per qualifying creator, links to both songs, and a practical way to audition each transition.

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

## How to read the scores

Every available own track is compared with every available track from each mutual. Public tracks are deduplicated by song ID and checked against the profile handle. Each mutual gets at most one pick. Scores are points, with a minimum of 20 and a requirement for shared musical evidence.

| Clue | Points |
| --- | ---: |
| Shared genre families | 25–35 |
| Shared instruments, moods and textures | up to 20 |
| Tempo fit, including half-time and double-time | −12 to 25 |
| Key relationship, including relative keys | −6 to 20 |
| One track marked instrumental | 5 |
| Durations within 25 seconds | 3 |

A genre match alone can qualify. The style descriptions are creative prompts and may differ from the recorded music. Missing tempo and key are shown as unknown. Verify timing, pitch, meter and vocal overlap by ear or in your DAW. Check the creator’s permission and applicable rights before sharing a mashup, even if Suno shows remix enabled.

## Scope and privacy

The scan visits all detected mutuals and uses the **initial public song selection** embedded in each profile page. Older songs, private songs, tracks without readable metadata and songs loaded by additional scrolling may be absent. Abbreviated follower counts and changes to Suno’s page layout can prevent a scan.

The extension runs only on https://suno.com/. It reads the visible follower list and requests public profile pages without credentials. It does not change follows, send messages, retrieve audio, upload reports or use external analytics. Reports include handles and links. Review before sharing.

## Development

No build step. Run `node --test test.cjs` with a recent Node.js installation. Test files and the sample report are excluded from the release ZIP. To update, extract a new release over the existing folder, click **Reload** in the extensions manager and refresh Suno.

Independent project by Cutthroat Carnivore. Unaffiliated with Suno.
