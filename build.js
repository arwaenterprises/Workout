// Scans the folders next to this file and updates workouts.json.
// Existing settings are kept; new folders and new videos are added.
'use strict';
const fs = require('fs');
const path = require('path');

const root = __dirname;
const jsonPath = path.join(root, 'workouts.json');
const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const isVideo = (name) => /\.(mp4|webm|m4v)$/i.test(name);
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

// "02 - shoulder_press.mp4" -> "Shoulder Press"; "3.mp4" -> "Exercise 3"
function exerciseName(file, position) {
  const base = file.replace(/\.[^.]+$/, '');
  const text = base.replace(/^\d+\s*[-_.)]*\s*/, '').replace(/[-_]+/g, ' ').trim();
  if (!text) return 'Exercise ' + position;
  return text.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

const folders = new Map();
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
  const files = fs.readdirSync(path.join(root, entry.name));
  const videos = files.filter(isVideo).sort(natural);
  const unsupported = files.filter((f) => /\.(mov|avi|mkv|wmv)$/i.test(f));
  if (unsupported.length) {
    console.log(`SKIPPED in "${entry.name}" (TVs need .mp4): ${unsupported.join(', ')}`);
  }
  if (videos.length) folders.set(entry.name, videos);
}

// Keep the existing order, drop folders that are gone, then append new ones.
const workouts = data.workouts.filter((w) => folders.has(w.folder));
for (const name of [...folders.keys()].sort(natural)) {
  if (!workouts.some((w) => w.folder === name)) {
    workouts.push({ folder: name, title: name, exercises: [] });
    console.log('New workout: ' + name);
  }
}

for (const workout of workouts) {
  const videos = folders.get(workout.folder);
  workout.exercises = workout.exercises.filter((e) => videos.includes(e.file));
  for (const file of videos) {
    if (workout.exercises.some((e) => e.file === file)) continue;
    const name = exerciseName(file, workout.exercises.length + 1);
    workout.exercises.push({ file, name, tip: 'Follow the movement in the video.', hold: 'each hand' });
    console.log(`  added to ${workout.folder}: ${name}`);
  }
}

data.workouts = workouts;
fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2) + '\n');
console.log(`Ready: ${workouts.map((w) => `${w.title} (${w.exercises.length})`).join(', ')}`);

// Stamp the page with each file's fingerprint, so TVs and phones never run an old saved copy.
const crypto = require('crypto');
const htmlPath = path.join(root, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
for (const file of ['style.css', 'icons.js', 'player.js']) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const version = crypto.createHash('sha1').update(text).digest('hex').slice(0, 8);
  html = html.replace(new RegExp('"' + file.replace('.', '\\.') + '(\\?v=\\w+)?"'), `"${file}?v=${version}"`);
}
fs.writeFileSync(htmlPath, html);
