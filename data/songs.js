/* =========================== [music library] ============================== *
 * Folder-based music system:
 * - Each mood maps to one audio directory.
 * - Browser cannot scan filesystem directly on static hosting.
 * - Keep a small manifest list grouped by folder (easy to maintain).
 *
 * Adding new songs:
 * 1) put file into the mood folder
 * 2) add one line into AUDIO_MANIFEST[mood]
 */
const MOOD_FOLDER_MAP = Object.freeze({
  chill:'assets/audio/moodchill/',
  happy:'assets/audio/moodhappy/',
  sad:'assets/audio/moodsad/',
  sleep:'assets/audio/moodsleep/',
  study:'assets/audio/moodstudy/'
});

const AUDIO_MANIFEST = Object.freeze(
  (window.__AUDIO_MANIFEST__ && typeof window.__AUDIO_MANIFEST__ === 'object')
    ? window.__AUDIO_MANIFEST__
    : {
      chill:Object.freeze([
        'assets/audio/moodchill/Tokyo.mp3',
        'assets/audio/moodchill/Obsidian.mp3',
        'assets/audio/moodchill/Desolate.mp3'
      ]),
      happy:Object.freeze([
        'assets/audio/moodhappy/CORTIS 코르티스 GO Conceptual Performance Film.mp3',
        'assets/audio/moodhappy/ROSÉ Bruno Mars APT.Official Music Video.mp3',
        'assets/audio/moodhappy/Hearts2Hearts 하츠투하츠 RUDE MV.mp3'
      ]),
      sad:Object.freeze([
        'assets/audio/moodsad/Lyric Video.mp3',
        'assets/audio/moodsad/Billie Eilish BIRDS OF A FEATHER Official Music Video.mp3',
        'assets/audio/moodsad/Lady Gaga Bruno Mars Die With A Smile Official Music Video.mp3'
      ]),
      sleep:Object.freeze([
        'assets/audio/moodsleep/Wave to Earth Playlist.mp3',
        'assets/audio/moodsleep/ByErik ヵ desolate Slowed.mp3',
        'assets/audio/moodsleep/Nến Và Hoa RHYMASTIC Entertainment.mp3'
      ]),
      study:Object.freeze([
        'assets/audio/moodstudy/Studying music】.mp3',
        'assets/audio/moodstudy/𝐩𝐥𝐚𝐲𝐥𝐢𝐬𝐭 𝐟𝐨𝐫 𝐬𝐭𝐮𝐝𝐲𝐢𝐧𝐠 𝐜𝐚𝐥𝐦 𝐩𝐥𝐚𝐲𝐥𝐢𝐬𝐭 𝐭𝐨 𝐫𝐞𝐥𝐚𝐱 𝐆𝐢𝐛𝐫𝐚𝐧 𝐀𝐥𝐜𝐨𝐜𝐞𝐫 𝐩𝐥𝐚𝐲𝐥𝐢𝐬𝐭 🕯.mp3'
      ])
    }
);

const LEGACY_FALLBACK = Object.freeze({
  chill:'assets/audio/chill.mp3',
  happy:'assets/audio/happy.mp3',
  sad:'assets/audio/sad.mp3',
  sleep:'assets/audio/sleep.mp3',
  study:'assets/audio/study.mp3'
});

const SUPPORTED_AUDIO_EXT = /\.(mp3|wav|ogg)$/i;

function fileBase(path){
  return (path.split('/').pop() || path).replace(/\.[^/.]+$/,'');
}

function extractTrackInfo(path) {
  const raw = fileBase(path).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  let splitIndex = raw.lastIndexOf(' - ');
  let dashLen = 3;
  
  if (splitIndex === -1) {
    let dashes = [];
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === '-') dashes.push(i);
    }
    
    if (dashes.length > 0) {
      splitIndex = dashes[dashes.length - 1];
      dashLen = 1;
      
      // Heuristic: skip acronym dashes (like M-TP) by checking if both sides are uppercase
      for (let i = dashes.length - 1; i >= 0; i--) {
        let idx = dashes[i];
        if (idx > 0 && idx < raw.length - 1) {
          let before = raw[idx - 1];
          let after = raw[idx + 1];
          let isBeforeUpper = before.toUpperCase() === before && before.toLowerCase() !== before;
          let isAfterUpper = after.toUpperCase() === after && after.toLowerCase() !== after;
          
          if (isBeforeUpper && isAfterUpper) continue;
        }
        splitIndex = idx;
        break;
      }
    }
  }
  
  if (splitIndex !== -1) {
    return {
      title: raw.substring(0, splitIndex).trim(),
      artist: raw.substring(splitIndex + dashLen).trim() || 'Unknown Artist'
    };
  }
  
  return {
    title: raw,
    artist: 'Unknown Artist'
  };
}

function createTrack(mood, file, index){
  let hash = 0;
  for (let i = 0; i < file.length; i++) {
    hash = ((hash << 5) - hash) + file.charCodeAt(i);
    hash |= 0;
  }
  
  const info = extractTrackInfo(file);
  
  return {
    id: `${mood}-${index}-${Math.abs(hash).toString(36)}`,
    mood,
    file,
    title: info.title || 'Unknown Track',
    artist: info.artist
  };
}

function buildMusicLibrary(){
  const byMood = {};
  
  // First, parse everything in the manifest dynamically
  for (const category of Object.keys(AUDIO_MANIFEST)) {
    const files = (AUDIO_MANIFEST[category] || []).filter(f => SUPPORTED_AUDIO_EXT.test(f));
    const list = files.map((file, index) => createTrack(category, file, index));
    byMood[category] = list; 
  }

  // Ensure all standard MOODS are present for backward compatibility
  for (const mood of MOODS) {
    if (!byMood[mood]) {
      byMood[mood] = LEGACY_FALLBACK[mood] ? [createTrack(mood, LEGACY_FALLBACK[mood], 0)] : [];
    }
  }

  // Freeze all categories
  for (const key of Object.keys(byMood)) {
    byMood[key] = Object.freeze(byMood[key]);
  }

  return Object.freeze(byMood);
}

const MUSIC_LIBRARY = buildMusicLibrary();
const TRACK_BY_ID = Object.freeze(
  Object.fromEntries(Object.values(MUSIC_LIBRARY).flat().map(t=>[t.id,t]))
);
