'use strict';
// ===== What each Pokémon move looks like =====
// js/main.js draws Pokémon moves with effects from pixelfx (js/pixelfx.js; tools/build-pixelfx.mjs bakes them, MIT,
// img/CREDITS.md), frame by frame at one of their pixels per art pixel, as the crossover fighters' attacks are drawn.
// A move's look names an effect for each part of it. 'effect' or 'effect:ramp': an effect from a grey picture
// (pixelfx-atk.png, pixelfx-mong.png) is painted in a ramp from XPAL (js/crossmoves.js) or MFX_PAL below, its type's own
// if none is named; one from a picture in colour (pixelfx-mona.png, pixelfx-monb.png) is drawn as it is.
//   shot   flies as the projectile, turned the way it goes      hit    where a shot lands, or on whoever a dash hits
//   hex    where a status move's shot lands                      blow   a melee move: a swing carried with whoever swings,
//   beam   a beam, from the mouth along its reach                       or a blow on whoever it hits (main.js's M_CARRY)
//   cone   a spray: from the mouth, carried, or across its middle area   a blast as wide as the move (a nova, an ultimate's)
//   land   where a leap, flight or dig comes down               zone   each strike of a rain or erupt ultimate
//   self   a move on oneself (a buff, a guard, a heal)           dash   worn through a dash: an aura, or a carried swing
//   drain  from whoever is hit back to the user, for a move that drains (a drain move gets it unless it names another)
//   wall   the ground bursting where each rock of a wall comes up (Rock Tomb, Rock Slide, Ancient Power)
// MFX_TYPE: each type's look. MFX_MOVE: what a move has of its own, over its type's.
// The tests and tools/sim.js do not load this file.

// More ramps (dark to bright), for the types XPAL has none to suit.
const MFX_PAL = {
  cream: ['#16120e', '#302a22', '#4e4638', '#746a56', '#9c9278', '#c4bca2', '#e8e2cc', '#ffffff'],
  sky: ['#0a1426', '#16284a', '#264476', '#3e68a4', '#6492cc', '#98c0ec', '#d4e8ff', '#ffffff'],
  rock: ['#14100a', '#2c2418', '#4a3e2a', '#6c5c40', '#907c5a', '#b4a07c', '#dccaa8', '#fff8e6'],
  dragon: ['#0a0824', '#181252', '#261e8a', '#3a32c4', '#5c56ec', '#8e8cff', '#ccccff', '#ffffff'],
  night: ['#060408', '#140e18', '#261a2c', '#3c2a46', '#563e62', '#7a5e88', '#b098bc', '#efe2f6'],
  fairy: ['#280c20', '#54183e', '#882c64', '#c04890', '#e872b4', '#ff9cd0', '#ffd4ec', '#ffffff'],
  brawl: ['#1c0e06', '#3e1e0a', '#6a3410', '#9c5216', '#d07a22', '#f4a648', '#ffd898', '#ffffff'],
};
const MFX_TYPE = [
  /* Normal */ 'pal=cream shot=orb hit=hit hex=confused blow=hit cone=breath beam=beam area=burst land=slam zone=strike self=charge dash=charge wall=dirt',
  /* Fighting */ 'pal=brawl shot=orb hit=punch hex=hit blow=punch cone=breath beam=beam area=slam land=slam zone=slam self=rage:red dash=charge wall=dirt',
  /* Flying */ 'pal=sky shot=disc hit=hit hex=hit blow=slash cone=breath beam=beam area=twist land=feather zone=twist self=feather dash=charge wall=dirt',
  /* Poison */ 'pal=toxic shot=orb hit=acid hex=spore blow=thrust cone=breath beam=beam area=pop land=acid zone=acid self=charge dash=charge wall=dirt',
  /* Ground */ 'pal=earth shot=orb hit=dirt hex=dirt blow=hit cone=spike beam=beam area=quake+dirt land=dirt zone=spike self=charge dash=charge wall=dirt',
  /* Rock */ 'pal=rock shot=orb hit=pop hex=pop blow=hit cone=dirt beam=beam area=spike land=dirt zone=dirt self=charge dash=charge wall=dirt',
  /* Bug */ 'pal=lime shot=orb hit=hit hex=spore blow=xslash cone=breath beam=beam area=burst land=slam zone=burst self=charge dash=charge wall=dirt',
  /* Ghost */ 'pal=ghost shot=orb hit=tendril hex=tendril blow=claw cone=breath beam=beam area=dark land=tendril zone=dark self=rune dash=charge wall=dirt',
  /* Steel */ 'pal=white shot=disc hit=hit hex=hit blow=slash cone=breath beam=beam area=slam land=slam zone=strike self=shield dash=charge wall=dirt',
  /* Fire */ 'pal=fire shot=fire hit=pop hex=pop blow=hit cone=fbreath beam=flame area=fring land=fring zone=pillar self=charge dash=charge wall=dirt',
  /* Water */ 'pal=aqua shot=orb hit=splash hex=splash blow=splash cone=wave beam=jet area=wave land=splash zone=geyser self=shield dash=charge wall=dirt',
  /* Grass */ 'pal=green shot=disc hit=hit hex=spore blow=vine cone=leaves beam=beam area=leaves land=thorns zone=thorns self=bloom dash=charge wall=dirt',
  /* Electric */ 'pal=volt shot=bolt hit=zap hex=zap blow=zap cone=clap beam=beam area=clap land=clap zone=strike self=charge dash=charge wall=dirt',
  /* Psychic */ 'pal=pink shot=orb hit=pop hex=confused blow=hit cone=breath beam=beam area=burst land=burst zone=smite self=rune dash=charge wall=dirt',
  /* Ice */ 'pal=ice shot=lance hit=shatter hex=flake blow=hit cone=frost beam=frost area=flake land=spikes zone=spikes self=charge dash=charge wall=dirt',
  /* Dragon */ 'pal=dragon shot=orb hit=pop hex=pop blow=claw cone=breath beam=beam area=burst land=slam zone=stars:fire self=rage dash=charge wall=dirt',
  /* Dark */ 'pal=night shot=orb hit=hit hex=dark blow=claw cone=breath beam=beam area=dark land=dark zone=dark self=rune dash=charge wall=dirt',
  /* Fairy */ 'pal=fairy shot=orb hit=pop hex=pop blow=hit cone=breath beam=beam area=burst land=burst zone=smite self=bless dash=charge wall=dirt',
];
const MFX_MOVE = {
  // Normal
  'Tackle': 'blow=hit', 'Slash': 'blow=slash', 'Scratch': 'blow=claw', 'Crush Claw': 'blow=claw', 'Fury Swipes': 'blow=claw', 'Fury Attack': 'blow=thrust',
  'Horn Attack': 'blow=thrust', 'Pound': 'blow=punch', 'Dizzy Punch': 'blow=punch', 'Double Hit': 'blow=punch', 'Strength': 'blow=hammer', 'Rapid Spin': 'blow=spin',
  'Slam': 'blow=sweep', 'Tail Slap': 'blow=sweep', 'Hyper Fang': 'blow=claw', 'Covet': 'blow=hit:pink', 'Retaliate': 'blow=punch',
  'Body Slam': 'land=slam', 'Stomp': 'land=hammer', 'Mega Kick': 'land=hammer', 'Hyper Beam': 'beam=beam:gold', 'Judgment': 'beam=beam:gold zone=smite:gold',
  'Uproar': 'beam=beam:cream', 'Hyper Voice': 'cone=breath:cream', 'Razor Wind': 'cone=breath:sky', 'Swift': 'cone=stars:gold', 'Tera Starstorm': 'cone=stars:pink',
  'Boomburst': 'area=pop', 'Swords Dance': 'self=charge:white', 'Focus Energy': 'self=charge:red', 'Howl': 'self=rage', 'Work Up': 'self=rage', 'Growth': 'self=bloom',
  'Sharpen': 'self=charge:white', 'Shell Smash': 'self=charge:red', 'Harden': 'self=shield', 'Defense Curl': 'self=shield', 'Protect': 'self=shield:green',
  'Double Team': 'self=warpout', 'Slack Off': 'self=bless', 'Recover': 'self=bless', 'Milk Drink': 'self=bless', 'Wish': 'self=bless', 'Morning Sun': 'self=bless',
  'Tri Attack': 'shot=orb:gold', 'Hidden Power': 'shot=orb:white', 'Echoed Voice': 'shot=disc', 'Round': 'shot=disc', 'Terrain Pulse': 'shot=orb:green',
  'Tera Blast': 'shot=orb:white', 'Giga Impact': 'dash=charge:gold', 'Quick Attack': 'dash=charge:white', 'Hyper Drill': 'dash=spin', 'Multi-Attack': 'dash=charge:white',
  // Fighting
  'Double Kick': 'blow=punch', 'Wake-Up Slap': 'blow=punch', 'Brick Break': 'blow=cleave', 'Vital Throw': 'blow=hit', 'Force Palm': 'blow=punch', 'Arm Thrust': 'blow=punch',
  'Drain Punch': 'blow=punch', 'Bulk Up': 'self=rage', 'Detect': 'self=shield', 'Aura Sphere': 'shot=orb:ki hit=pop:ki', 'Focus Blast': 'beam=beam:ki',
  'Sky Uppercut': 'dash=upper', 'Upper Hand': 'dash=upper', 'Cross Chop': 'dash=xslash', 'Dynamic Punch': 'hit=pop', 'Hammer Arm': 'land=hammer', 'Axe Kick': 'land=hammer',
  'Jump Kick': 'land=slam', 'High Jump Kick': 'land=slam', 'Body Press': 'land=slam',
  // Flying
  'Wing Attack': 'blow=feather', 'Steel Wing': 'blow=slash', 'Drill Peck': 'blow=thrust', 'Peck': 'blow=thrust', 'Pluck': 'blow=thrust', 'Aerial Ace': 'blow=slash',
  'Dual Wingbeat': 'blow=slash', 'Acrobatics': 'blow=flurry', 'Hurricane': 'beam=beam:sky zone=twist', 'Aeroblast': 'beam=beam:sky', 'Tailwind': 'self=feather',
  'Roost': 'self=feather', 'Air Cutter': 'cone=breath:sky', 'Air Slash': 'hit=xslash', 'Sky Attack': 'land=burst:gold', 'Brave Bird': 'dash=charge:sky', 'Dragon Ascent': 'dash=charge:sky',
  // Poison
  'Sludge Wave': 'area=pop zone=acid', 'Poison Powder': 'hex=spore', 'Toxic': 'hex=acid', 'Poison Gas': 'hex=gas', 'Poison Jab': 'blow=thrust', 'Poison Fang': 'blow=claw',
  'Cross Poison': 'blow=xslash', 'Acid': 'cone=breath', 'Acid Armor': 'self=shield', 'Clear Smog': 'hit=gas', 'Smog': 'hit=gas',
  // Ground
  'Earthquake': 'area=quake+dirt', 'Bulldoze': 'area=quake+dirt', 'Drill Run': 'blow=spin', 'Dig': 'land=dirt', 'Earth Power': 'beam=beam zone=spike',
  'Stomping Tantrum': 'land=quake+dirt', 'High Horsepower': 'land=quake+dirt', 'Bone Rush': 'shot=disc:cream', 'Bonemerang': 'shot=disc:cream', 'Precipice Blades': 'cone=spike zone=spike:fire',
  'Scorching Sands': 'shot=orb:fire',
  // Rock
  'Stone Edge': 'shot=lance zone=spike', 'Rock Slide': 'wall=dirt zone=dirt', 'Rock Polish': 'self=charge', 'Meteor Beam': 'beam=beam:gold zone=stars:gold',
  'Power Gem': 'shot=disc:gold hit=pop:gold', 'Rock Tomb': 'wall=spike', 'Rollout': 'blow=spin', 'Ancient Power': 'wall=pillar zone=pillar',
  // Bug
  'Bug Bite': 'blow=claw', 'X-Scissor': 'blow=xslash', 'Leech Life': 'blow=claw', 'Lunge': 'blow=thrust', 'Megahorn': 'dash=thrust', 'Signal Beam': 'shot=bolt',
  'Silver Wind': 'shot=disc:white', 'U-turn': 'blow=spin', 'Pin Missile': 'shot=lance', 'Tail Glow': 'self=charge:volt', 'Quiver Dance': 'self=rune',
  'Skitter Smack': 'blow=hit', 'Pounce': 'land=slam',
  // Ghost
  'Shadow Ball': 'shot=orb:shadow hit=dark:shadow', 'Ominous Wind': 'shot=disc', 'Astonish': 'blow=tendril', 'Shadow Sneak': 'dash=charge:shadow',
  'Phantom Force': 'land=tendril', 'Shadow Force': 'land=dark:shadow', 'Shadow Claw': 'blow=claw', 'Shadow Punch': 'blow=punch',
  // Steel
  'Flash Cannon': 'shot=orb:white', 'Iron Tail': 'dash=sweep', 'Iron Defense': 'self=shield', 'Autotomize': 'self=charge', 'Bullet Punch': 'hit=punch',
  'Iron Head': 'blow=hit', 'Metal Claw': 'blow=claw', 'Steel Beam': 'beam=beam:white', 'Meteor Mash': 'land=stars:white', 'Doom Desire': 'beam=beam:white zone=smite:white',
  'Mirror Shot': 'shot=disc', 'Gear Grind': 'blow=spin', 'Sunsteel Strike': 'dash=charge:gold', 'Smart Strike': 'blow=thrust', 'Double Iron Bash': 'blow=punch',
  'Gigaton Hammer': 'hit=hammer', 'Spin Out': 'dash=spin',
  // Fire
  'Flamethrower': 'beam=flame', 'Flame Burst': 'hit=fring', 'Will-O-Wisp': 'shot=fire:ki hex=pop:ki', 'Inferno': 'beam=flame', 'Blast Burn': 'beam=flame zone=pillar',
  'Heat Wave': 'cone=fbreath', 'Fire Blast': 'beam=flame zone=fring', 'Overheat': 'beam=flame', 'Flame Wheel': 'blow=spin', 'Mystical Fire': 'shot=fire:pink',
  'Fire Punch': 'blow=punch', 'Lava Plume': 'area=fring', 'Eruption': 'cone=fbreath zone=pillar', 'Sacred Fire': 'shot=fire:gold', 'Fusion Flare': 'beam=flame',
  'Blue Flare': 'beam=beam:ki', 'Fire Fang': 'blow=claw', 'Shell Trap': 'cone=fbreath', 'Mind Blown': 'area=pop', 'Flame Charge': 'blow=pop', 'Pyro Ball': 'shot=fire',
  'Incinerate': 'cone=fbreath', 'Fire Lash': 'blow=whip', 'Armor Cannon': 'beam=flame',
  // Water
  'Hydro Pump': 'beam=jet', 'Hydro Cannon': 'beam=jet', 'Surf': 'area=wave zone=geyser', 'Aqua Tail': 'dash=sweep', 'Dive': 'land=geyser', 'Razor Shell': 'blow=slash',
  'Crabhammer': 'hit=hammer', 'Waterfall': 'blow=splash', 'Muddy Water': 'cone=wave zone=geyser', 'Bubble': 'cone=breath', 'Water Spout': 'cone=wave zone=geyser',
  'Clamp': 'blow=claw', 'Whirlpool': 'hit=twist', 'Origin Pulse': 'cone=wave zone=geyser', 'Water Shuriken': 'shot=disc', 'Withdraw': 'self=shield', 'Aqua Cutter': 'blow=slash',
  // Grass
  'Vine Whip': 'hit=vine', 'Power Whip': 'dash=vine zone=thorns', 'Sleep Powder': 'hex=spore:aqua', 'Stun Spore': 'hex=spore:volt', 'Spore': 'hex=spore:rose',
  'Grass Whistle': 'hex=confused', 'Solar Beam': 'beam=beam:gold', 'Razor Leaf': 'cone=leaves', 'Petal Blizzard': 'area=leaves', 'Frenzy Plant': 'beam=beam zone=thorns',
  'Petal Dance': 'beam=beam:rose', 'Leaf Storm': 'beam=beam zone=leaves', 'Seed Bomb': 'shot=orb hit=pop', 'Bullet Seed': 'shot=orb', 'Synthesis': 'self=bloom',
  'Leaf Blade': 'dash=slash', 'Solar Blade': 'dash=slash:gold', 'Wood Hammer': 'land=hammer', 'Needle Arm': 'blow=thrust', 'Horn Leech': 'blow=thrust',
  'Branch Poke': 'blow=thrust', 'Leaf Tornado': 'hit=leaves', 'Grassy Glide': 'blow=slash', 'Ivy Cudgel': 'shot=orb',
  // Electric
  'Electroweb': 'cone=clap', 'Thunderbolt': 'zone=strike', 'Discharge': 'area=clap', 'Thunder Wave': 'hex=zap', 'Thunder': 'zone=strike', 'Charge': 'self=charge',
  'Thunder Punch': 'blow=punch', 'Spark': 'blow=zap', 'Supercell Slam': 'land=clap', 'Zing Zap': 'blow=zap', 'Plasma Fists': 'hit=punch', 'Aura Wheel': 'shot=disc',
  'Bolt Beak': 'dash=thrust',
  // Psychic
  'Psychic': 'beam=beam', 'Hypnosis': 'hex=confused', 'Agility': 'self=warpout', 'Psybeam': 'shot=disc', 'Zen Headbutt': 'blow=hit', 'Future Sight': 'zone=smite',
  'Rest': 'self=bless', 'Meditate': 'self=rune', 'Calm Mind': 'self=rune', 'Psychic Fangs': 'hit=claw', 'Confusion': 'hit=confused', 'Cosmic Power': 'self=shield:dragon',
  'Light Screen': 'self=shield', 'Reflect': 'self=shield', 'Psycho Cut': 'shot=disc', 'Prismatic Laser': 'beam=beam:white', 'Psychic Noise': 'shot=disc', 'Psyblade': 'blow=slash',
  // Ice
  'Blizzard': 'cone=frost zone=flake', 'Ice Beam': 'beam=frost', 'Icicle Crash': 'zone=spikes', 'Frost Breath': 'shot=orb', 'Ice Punch': 'blow=punch',
  'Ice Fang': 'blow=claw', 'Ice Spinner': 'blow=spin', 'Ice Hammer': 'land=spikes',
  // Dragon
  'Twister': 'cone=twist', 'Dual Chop': 'blow=xslash', 'Dragon Dance': 'self=rage', 'Breaking Swipe': 'cone=sweep', 'Dragon Claw': 'blow=claw',
  'Draco Meteor': 'zone=stars:fire', 'Dragon Tail': 'hit=reap', 'Spacial Rend': 'beam=beam:pink', 'Dragon Breath': 'shot=fire', 'Eternabeam': 'beam=beam:red',
  'Scale Shot': 'shot=disc', 'Glaive Rush': 'dash=thrust', 'Outrage': 'dash=charge:red',
  // Dark
  'Bite': 'blow=claw', 'Crunch': 'blow=claw', 'Jaw Lock': 'blow=claw', 'Thief': 'blow=claw', 'Night Slash': 'blow=reap', 'Brutal Swing': 'area=sweep',
  'Dark Pulse': 'hit=dark', 'Night Daze': 'hit=dark', 'Payback': 'blow=punch', 'Lash Out': 'blow=punch', 'Nasty Plot': 'self=rune', 'Hone Claws': 'self=rage',
  'False Surrender': 'blow=slash', 'Kowtow Cleave': 'dash=cleave', 'Dark Void': 'hex=dark',
  // Fairy
  'Dazzling Gleam': 'cone=stars', 'Moonblast': 'beam=beam:white', 'Fairy Wind': 'shot=disc', 'Alluring Voice': 'shot=disc', 'Moonlight': 'self=bless',
  'Springtide Storm': 'cone=leaves',
};
if (typeof XPAL !== 'undefined') Object.keys(MFX_PAL).forEach(function (k) { if (!XPAL[k]) XPAL[k] = MFX_PAL[k]; });
// 'role=effect:ramp ...' to { role: { k, pal } }, the ramp its type's (pal) where none is named.
// 'quake+dirt': a blast of two effects (the second at its heart).
function mfxParse(s, pal) {
  const o = {}; s.split(' ').forEach(function (w) { const a = w.split('='); if (a[0] === 'pal') { o.pal = a[1]; return; }
    const R = a[1].split('+').map(function (e) { const b = e.split(':'); return { k: b[0], pal: b[1] || pal }; }); if (R[1]) R[0].and = R[1]; o[a[0]] = R[0]; });
  return o;
}
