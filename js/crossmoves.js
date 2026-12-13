'use strict';
// ===== The crossover fighters' own moves =====
// Without this file a fighter in js/cross.js plays with four Pokémon moves that stand in for its own; with it, js/game.js
// gives each fighter the moves below instead: Goku's Kamehameha, Ryu's Hadouken, Sonic's Homing Attack, Mega Man's
// Mega Buster. They play by the same rules as Pokémon moves (a kind from game.js's mp(), a type, a power), so the fighters
// keep the balance their stand-in moves gave them, and js/main.js draws them with effects from pixelfx (img/pixelfx-atk.png),
// coloured each move's own way.
// The tests and tools/sim.js load neither this file nor js/cross.js.

// XPAL: the colour ramps, dark to bright, that a move's effect is painted in (each grey step of the effect, darkest to
// white, takes the colour at the same place along its ramp).
const XPAL = {
  ki: ['#081430', '#0c2a6a', '#1450b8', '#2484e8', '#4cb4ff', '#94dcff', '#d4f4ff', '#ffffff'],
  gold: ['#2a1804', '#5a3808', '#9a6410', '#d89a18', '#f8c830', '#ffe468', '#fff6b8', '#ffffff'],
  violet: ['#140828', '#301050', '#561c8c', '#8030c4', '#a860e8', '#cc98ff', '#ecd4ff', '#ffffff'],
  pink: ['#2a0818', '#5c1038', '#9a1c64', '#d63894', '#f468bc', '#ffa0d8', '#ffd8ee', '#ffffff'],
  red: ['#2a0406', '#5c0a0e', '#9c1418', '#d8281e', '#ff5432', '#ff9870', '#ffd6c4', '#ffffff'],
  fire: ['#1f0b10', '#4a1118', '#8c1d1c', '#cc3a1a', '#f2701f', '#ffae35', '#ffe27a', '#fff8d6'],
  green: ['#041c0c', '#0a3e1a', '#127030', '#1ea648', '#40d468', '#8cf090', '#d4ffd0', '#ffffff'],
  lime: ['#141c04', '#2e4008', '#4e7010', '#7aa818', '#a8d830', '#d4f070', '#f4ffc0', '#ffffff'],
  aqua: ['#04182a', '#08345a', '#0c5890', '#1684c0', '#30b0e0', '#78d8f4', '#c8f4ff', '#ffffff'],
  ice: ['#0c1430', '#162c5c', '#1f4f94', '#2f7fcc', '#58b4ec', '#9bdcff', '#d8f4ff', '#ffffff'],
  volt: ['#1c1404', '#403008', '#7a6010', '#b89418', '#e8c828', '#fff060', '#fffcc0', '#ffffff'],
  shadow: ['#08040e', '#180a24', '#2c1040', '#481a5e', '#6e2c80', '#9c50a8', '#d098d0', '#ffffff'],
  dark: ['#0a0204', '#200608', '#3c0a10', '#601018', '#8c1a24', '#c03440', '#f08080', '#ffffff'],
  blood: ['#180204', '#3a060a', '#640c12', '#94141c', '#c42630', '#e85c5c', '#ffb0a8', '#ffffff'],
  white: ['#101418', '#262e36', '#465260', '#6c7a88', '#98a6b4', '#c4d0da', '#e8f0f6', '#ffffff'],
  earth: ['#1a1008', '#3a2412', '#5e3c1c', '#86582a', '#ac7c40', '#d0a464', '#ecd4a4', '#fff8e8'],
  rose: ['#2a0a14', '#5a1428', '#922444', '#cc3c64', '#f0648a', '#ffa0b8', '#ffd8e2', '#ffffff'],
  toxic: ['#140a1c', '#2c1438', '#4a2058', '#6c2c78', '#8c4a98', '#b080c0', '#dcc0e4', '#ffffff'],
  wind: ['#0c1a1c', '#183438', '#2c5a5c', '#4a8a84', '#74b8ac', '#a8dcd0', '#dcf6f0', '#ffffff'],
  ghost: ['#100c1c', '#241c3a', '#3e3260', '#5e528a', '#8478b4', '#b0a8d8', '#e0dcf4', '#ffffff'],
};

// XMOVES: name -> [type, power, kind, special (1) or physical (0), look, status, its chance in %, drains (1)].
// kind: as game.js's mp() has them (shot, beam, melee, dash...). A fighter's Ultimate is marked by the kind it plays as
// (rain, erupt, beam, nova, shot, dash, flurry, air, cone: game.js's UQ). status: 1 paralysis, 3 freeze, 4 burn, 5 poison,
// 6 slow. look: 'effect:ramp', an effect from js/pixelfx.js's grey picture and a ramp from XPAL.
const XMOVES = {
  // Dragon Ball
  'Ki Blast': ['fighting', 60, 'shot', 1, 'orb:ki'],
  'Kamehameha': ['fighting', 70, 'beam', 1, 'beam:ki'],
  'Meteor Combination': ['fighting', 120, 'dash', 0, 'punch:gold'],
  'Kaio-ken': ['normal', 0, 'power', 0, 'charge:red'],
  'Spirit Bomb': ['fighting', 150, 'shot', 1, 'orb:ki'],
  'Saiyan Strike': ['fighting', 75, 'melee', 0, 'punch:gold'],
  'Galick Gun': ['dark', 85, 'beam', 1, 'beam:violet'],
  'Saiyan Rush': ['fighting', 100, 'dash', 0, 'punch:gold'],
  'Saiyan Pride': ['dark', 0, 'power', 0, 'charge:violet'],
  'Big Bang Attack': ['fighting', 120, 'shot', 1, 'orb:gold'],
  'Final Flash': ['fighting', 120, 'beam', 1, 'beam:gold'],
  'Super Ki Blast': ['fighting', 80, 'shot', 1, 'orb:gold'],
  'Dragon Dash': ['fighting', 85, 'dash', 0, 'punch:gold'],
  'Dragon Fist': ['fighting', 120, 'dash', 0, 'upper:gold'],
  'Super Saiyan': ['normal', 0, 'power', 0, 'charge:gold'],
  'Super Kamehameha': ['fighting', 150, 'beam', 1, 'beam:ki'],
  'Masenko': ['fighting', 80, 'beam', 1, 'beam:gold'],
  'Rising Knee': ['fighting', 85, 'dash', 0, 'upper:gold'],
  'Ki Scatter': ['normal', 60, 'cone', 1, 'breath:gold'],
  'Hidden Potential': ['psychic', 0, 'power', 0, 'charge:gold'],
  'Father-Son Kamehameha': ['fighting', 150, 'beam', 1, 'beam:ki'],
  'Lightning Rush': ['electric', 90, 'dash', 0, 'punch:volt'],
  'Super Saiyan 2': ['electric', 0, 'power', 0, 'charge:volt'],
  'One-Handed Kamehameha': ['fighting', 120, 'beam', 1, 'beam:ki'],
  'Rapid Kicks': ['fighting', 60, 'flurry', 0, 'flurry:gold'],
  'Galactic Donut': ['normal', 60, 'hook', 1, 'disc:gold'],
  'Die Die Missile': ['fighting', 80, 'shot', 1, 'orb:gold'],
  'Fusion Dance': ['normal', 0, 'power', 0, 'charge:gold'],
  'Victory Cannon': ['fighting', 150, 'shot', 1, 'orb:gold'],
  'Kamikaze Ghost': ['ghost', 80, 'shot', 1, 'orb:ghost'],
  'Victory Uppercut': ['fighting', 85, 'dash', 0, 'upper:gold'],
  'Super Ghost Kamikaze Attack': ['ghost', 120, 'rain', 1, 'pop:ghost'],
  'Death Beam': ['psychic', 65, 'shot', 1, 'bolt:pink'],
  'Death Saucer': ['dark', 80, 'shot', 1, 'disc:pink'],
  'Explosive Wave': ['dark', 80, 'nova', 1, 'burst:pink'],
  'Full Power': ['dark', 0, 'power', 0, 'charge:pink'],
  'Death Ball': ['psychic', 140, 'shot', 1, 'orb:red'],
  'Buu Slam': ['normal', 80, 'melee', 0, 'punch:pink'],
  'Chocolate Beam': ['fairy', 80, 'beam', 1, 'beam:pink'],
  'Angry Shout': ['normal', 90, 'cone', 1, 'breath:pink'],
  'Regenerate': ['normal', 0, 'heal', 0, 'charge:pink'],
  'Planet Burst': ['normal', 140, 'rain', 1, 'pop:pink'],
  'Stretch Arm': ['grass', 45, 'hook', 0, 'punch:green'],
  'Light Grenade': ['fighting', 80, 'shot', 1, 'orb:gold'],
  'Namekian Strike': ['fighting', 75, 'melee', 0, 'punch:green'],
  'Regeneration': ['grass', 0, 'heal', 0, 'charge:green'],
  'Special Beam Cannon': ['fighting', 120, 'beam', 1, 'beam:gold'],
  'Spirit Sword': ['psychic', 70, 'melee', 0, 'slash:ki'],
  'Vegito Rush': ['fighting', 85, 'dash', 0, 'punch:ki'],
  'Potara Power': ['normal', 0, 'power', 0, 'charge:ki'],
  'Final Kamehameha': ['fighting', 120, 'beam', 1, 'beam:ki'],
  // Dr. Slump
  'Headbutt Smash': ['normal', 70, 'melee', 0, 'punch:white'],
  'Kiiin Run': ['steel', 80, 'dash', 0, 'thrust:white'],
  'N\'cha Cannon': ['normal', 90, 'cone', 1, 'breath:white'],
  'Hoyoyo!': ['normal', 0, 'power', 0, 'charge:pink'],
  'Earth Splitter': ['normal', 150, 'nova', 0, 'slam:earth'],
  'Caramel Claw': ['dark', 60, 'melee', 0, 'claw:violet'],
  'Mashirito Laser': ['steel', 65, 'shot', 1, 'bolt:red'],
  'Caramel Missile': ['steel', 80, 'shot', 1, 'fire:fire'],
  'Evil Scheme': ['dark', 0, 'power', 0, 'charge:violet'],
  'Caramel Bomb Rain': ['steel', 140, 'rain', 1, 'pop:fire'],
  'Rocket Punch': ['steel', 40, 'dash', 0, 'punch:white'],
  'Spark Shot': ['electric', 50, 'shot', 1, 'bolt:volt'],
  'Caramel Cannon': ['steel', 80, 'shot', 1, 'orb:white'],
  'Armor Plating': ['steel', 0, 'guard', 0, 'burst:white'],
  'Mega Caramel Beam': ['steel', 140, 'beam', 1, 'beam:volt'],
  // Fist of the North Star
  'Hokuto Shinken': ['fighting', 60, 'melee', 0, 'punch:ki', 1, 30],
  'Tenha Kassatsu': ['fighting', 75, 'shot', 0, 'orb:ki'],
  'Hokuto Rush': ['fighting', 100, 'dash', 0, 'punch:ki'],
  'Battle Aura': ['normal', 0, 'power', 0, 'charge:ki'],
  'Hokuto Hyakuretsu Ken': ['fighting', 120, 'flurry', 0, 'flurry:ki'],
  'Hokuto Goshoha': ['fighting', 80, 'shot', 1, 'orb:gold'],
  'Gouken Strike': ['dark', 80, 'melee', 0, 'punch:violet'],
  'Kokuoh Stomp': ['fighting', 100, 'leap', 0, 'slam:violet'],
  'Conqueror\'s Aura': ['fighting', 0, 'power', 0, 'charge:violet'],
  'Tenshou Hyakuretsu Ken': ['fighting', 120, 'beam', 1, 'beam:gold'],
  // Kinnikuman
  'Meat Chop': ['fighting', 70, 'melee', 0, 'punch:white'],
  'Flying Body Press': ['normal', 85, 'leap', 0, 'slam:earth'],
  'Lariat Rush': ['fighting', 100, 'dash', 0, 'punch:white'],
  'Kaji-Ba Power': ['normal', 0, 'power', 0, 'charge:red'],
  'Kinniku Buster': ['fighting', 130, 'air', 0, 'slam:red'],
  // One Piece
  'Gum-Gum Gatling': ['fighting', 45, 'flurry', 0, 'punch:white'],
  'Gum-Gum Rocket': ['fighting', 100, 'dash', 0, 'punch:white'],
  'Armament Haki': ['normal', 0, 'power', 0, 'charge:red'],
  'Gum-Gum Axe': ['normal', 120, 'leap', 0, 'slam:earth'],
  'Gum-Gum Bazooka': ['normal', 150, 'dash', 0, 'pop:white'],
  'Gum-Gum Jet Pistol': ['normal', 40, 'dash', 0, 'punch:red'],
  'Gum-Gum Jet Gatling': ['normal', 70, 'flurry', 0, 'punch:red'],
  'Gum-Gum Jet Stamp': ['fighting', 85, 'dash', 0, 'punch:red'],
  'Gear Second': ['normal', 0, 'power', 0, 'charge:red'],
  'Gum-Gum Jet Bazooka': ['normal', 150, 'dash', 0, 'pop:red'],
  'Thunder Ball': ['electric', 40, 'shot', 1, 'orb:volt'],
  'Rain Tempo': ['water', 60, 'shot', 1, 'orb:aqua'],
  'Thunderbolt Tempo': ['electric', 90, 'beam', 1, 'beam:volt', 1, 10],
  'Mirage Tempo': ['psychic', 0, 'haste', 0, 'warpout:aqua'],
  'Thunder Lance Tempo': ['electric', 110, 'rain', 1, 'strike:volt'],
  'Cool Ball': ['water', 50, 'shot', 1, 'orb:aqua'],
  'Thunder Charge': ['electric', 80, 'nova', 1, 'burst:volt', 1, 30],
  'Cyclone Tempo': ['water', 80, 'shot', 1, 'orb:wind'],
  'Zeus Breeze Tempo': ['electric', 110, 'rain', 1, 'strike:volt'],
  'Oni Giri': ['steel', 70, 'melee', 0, 'xslash:white'],
  'Tatsumaki': ['flying', 60, 'melee', 0, 'spin:wind'],
  'Shishi Sonson': ['fighting', 100, 'dash', 0, 'thrust:white'],
  'Three Sword Style': ['normal', 0, 'power', 0, 'charge:white'],
  'Asura': ['steel', 110, 'flurry', 0, 'xslash:red'],
  'Party Table Kick Course': ['fighting', 60, 'flurry', 0, 'spin:white'],
  'Diable Jambe': ['fire', 80, 'melee', 0, 'spin:fire', 4, 10],
  'Concasse': ['fighting', 100, 'leap', 0, 'slam:fire'],
  'Black Leg Style': ['normal', 0, 'power', 0, 'charge:fire'],
  'Hell Memories': ['fire', 130, 'erupt', 1, 'pillar:fire'],
  'Dos Fleur Grab': ['psychic', 50, 'hook', 1, 'orb:pink'],
  'Cuatro Fleur Clutch': ['psychic', 80, 'shot', 1, 'orb:pink'],
  'Gigantesco Mano': ['dark', 80, 'nova', 1, 'slam:violet'],
  'Flower Bloom': ['psychic', 0, 'power', 0, 'charge:pink'],
  'Mil Fleur': ['dark', 120, 'rain', 1, 'slam:violet'],
  'Strong Right': ['steel', 40, 'hook', 0, 'punch:white'],
  'Fresh Fire': ['fire', 90, 'cone', 1, 'breath:fire', 4, 10],
  'Weapons Left': ['steel', 80, 'shot', 1, 'bolt:red'],
  'SUPER! Pose': ['steel', 0, 'guard', 0, 'burst:ki'],
  'Radical Beam': ['steel', 140, 'beam', 1, 'beam:ki'],
  // Kochikame
  'Police Baton': ['normal', 70, 'melee', 0, 'slash:white'],
  'Ryotsu Punch': ['fighting', 75, 'melee', 0, 'punch:white'],
  'Flying Tackle': ['normal', 85, 'leap', 0, 'slam:earth'],
  'Get-Rich Scheme': ['normal', 0, 'power', 0, 'charge:gold'],
  'Ryo-san Rampage': ['normal', 120, 'dash', 0, 'punch:gold'],
  // Naruto
  'Shadow Clone Barrage': ['fighting', 45, 'flurry', 0, 'punch:ki'],
  'Shuriken': ['normal', 45, 'multi', 0, 'disc:white'],
  'Rasengan': ['fighting', 85, 'dash', 1, 'burst:ki'],
  'Shadow Clone Jutsu': ['normal', 0, 'haste', 0, 'warpout:white'],
  'Rasenshuriken': ['flying', 110, 'shot', 1, 'disc:wind'],
  'Kusanagi': ['dark', 70, 'melee', 0, 'slash:violet'],
  'Fireball Jutsu': ['fire', 70, 'shot', 1, 'fire:fire', 4, 10],
  'Chidori': ['electric', 100, 'dash', 1, 'thrust:ki', 1, 20],
  'Sharingan': ['psychic', 0, 'haste', 0, 'charge:red'],
  'Kirin': ['electric', 110, 'rain', 1, 'strike:ki'],
  'Chakra Claws': ['fighting', 45, 'flurry', 0, 'claw:red'],
  'Nine-Tails Swipe': ['dark', 75, 'melee', 0, 'claw:red'],
  'Fox Rush': ['fighting', 85, 'dash', 0, 'punch:red'],
  'Nine-Tails Chakra': ['dark', 0, 'power', 0, 'charge:red'],
  'Tailed Beast Bomb': ['dark', 120, 'shot', 1, 'orb:shadow'],
  'Kunai Slash': ['normal', 60, 'melee', 0, 'slash:white'],
  'Lightning Hound': ['electric', 65, 'shot', 1, 'bolt:ki', 1, 10],
  'Raikiri': ['electric', 75, 'dash', 0, 'thrust:ki', 1, 20],
  'Sharingan Copy': ['normal', 0, 'haste', 0, 'charge:red'],
  'Kamui': ['normal', 120, 'nova', 1, 'dark:violet'],
  'Cherry Blossom Punch': ['fighting', 60, 'melee', 0, 'punch:rose', 1, 30],
  'Tsutenkyaku': ['fighting', 75, 'melee', 0, 'slam:rose'],
  'Chakra Rush': ['fairy', 90, 'dash', 0, 'punch:rose'],
  'Mystical Palm': ['fairy', 0, 'heal', 0, 'charge:green'],
  'Cherry Blossom Impact': ['fighting', 110, 'nova', 0, 'slam:rose'],
  // Bleach
  'Zangetsu Slash': ['dark', 70, 'melee', 0, 'slash:white'],
  'Flash Step': ['ghost', 40, 'blink', 0, 'warpin:white'],
  'Getsuga Tensho': ['ghost', 85, 'shot', 1, 'disc:ki'],
  'Bankai': ['dark', 0, 'power', 0, 'charge:red'],
  'Mugetsu': ['dark', 120, 'beam', 1, 'beam:shadow'],
  'Zabimaru': ['steel', 70, 'melee', 0, 'slash:red'],
  'Zabimaru Whip': ['dragon', 60, 'hook', 0, 'thrust:red'],
  'Hikotsu Taiho': ['fire', 85, 'beam', 1, 'beam:red', 4, 10],
  'Bankai: Hihio Zabimaru': ['normal', 0, 'power', 0, 'charge:red'],
  'Higa Zekko': ['steel', 110, 'erupt', 0, 'pillar:red'],
  'Sode no Shirayuki': ['ice', 55, 'cone', 1, 'breath:ice', 6, 100],
  'Hakuren': ['ice', 90, 'beam', 1, 'beam:ice', 3, 10],
  'Sokatsui': ['ghost', 80, 'shot', 1, 'orb:ki'],
  'Reiatsu Focus': ['ghost', 0, 'power', 0, 'charge:ice'],
  'Tsukishiro': ['ice', 110, 'rain', 1, 'pillar:ice'],
  'Hyorinmaru': ['ice', 60, 'shot', 1, 'lance:ice', 3, 10],
  'Hyoryu Senbi': ['ice', 90, 'beam', 1, 'beam:ice', 3, 10],
  'Ice Dragon': ['dragon', 85, 'shot', 1, 'fire:ice'],
  'Bankai: Daiguren': ['dragon', 0, 'power', 0, 'charge:ice'],
  'Hyoten Hyakkaso': ['ice', 130, 'rain', 1, 'pillar:ice'],
  'Brazo Derecha': ['steel', 40, 'dash', 0, 'punch:white'],
  'El Directo': ['fighting', 80, 'shot', 1, 'orb:ki'],
  'Diablo Punch': ['fighting', 100, 'dash', 0, 'punch:red'],
  'Brazo Derecha de Gigante': ['steel', 0, 'guard', 0, 'burst:white'],
  'La Muerte': ['fighting', 120, 'nova', 0, 'dark:shadow'],
  // D.Gray-man
  'Cross Claw': ['steel', 50, 'melee', 0, 'claw:white'],
  'Crown Clown Dash': ['fairy', 90, 'dash', 0, 'spin:white'],
  'Cross Grave': ['steel', 80, 'shot', 1, 'disc:white'],
  'Innocence Activate': ['normal', 0, 'power', 0, 'charge:white'],
  'Sword of Exorcism': ['fairy', 110, 'flurry', 0, 'xslash:white'],
  'Dark Boots Kick': ['flying', 60, 'melee', 0, 'slash:violet'],
  'Mizuchi': ['fighting', 60, 'flurry', 0, 'flurry:violet'],
  'Enbu Kirikaze': ['flying', 85, 'air', 0, 'twist:violet'],
  'Dark Boots': ['flying', 0, 'haste', 0, 'charge:violet'],
  'Crystal Type': ['flying', 140, 'air', 0, 'twist:violet'],
  // Hunter x Hunter
  'Fishing Rod Cast': ['normal', 40, 'hook', 0, 'thrust:white'],
  'Jajanken: Rock': ['fighting', 75, 'melee', 0, 'punch:gold'],
  'Jajanken: Paper': ['normal', 70, 'shot', 1, 'orb:gold'],
  'Ten': ['normal', 0, 'power', 0, 'charge:gold'],
  'Full-Power Jajanken': ['normal', 130, 'dash', 0, 'pop:gold'],
  'Narukami': ['electric', 75, 'shot', 1, 'bolt:ki', 1, 20],
  'Assassin Claw': ['dark', 70, 'melee', 0, 'claw:ki'],
  'Lightning Palm': ['electric', 90, 'dash', 0, 'thrust:ki'],
  'Godspeed': ['electric', 0, 'haste', 0, 'charge:ki'],
  'Godspeed: Whirlwind': ['electric', 130, 'dash', 0, 'thrust:ki'],
  // Yu Yu Hakusho
  'Fist of the Mortal Flame': ['fire', 75, 'melee', 0, 'punch:fire', 4, 10],
  'Katana Slash': ['dark', 70, 'melee', 0, 'slash:white'],
  'Flame Sword': ['fire', 60, 'melee', 0, 'slash:fire'],
  'Jagan Eye': ['psychic', 0, 'haste', 0, 'charge:violet'],
  'Dragon of the Darkness Flame': ['fire', 120, 'shot', 1, 'fire:violet'],
  'Rose Whip': ['grass', 45, 'hook', 0, 'thrust:rose'],
  'Rose Petal Storm': ['grass', 55, 'cone', 1, 'breath:rose'],
  'Thorn Whip Lash': ['grass', 90, 'dash', 0, 'slash:green'],
  'Demon Plant Seed': ['grass', 0, 'power', 0, 'charge:green'],
  'Ojigi Plant': ['grass', 120, 'erupt', 1, 'pillar:green'],
  'Spirit Gun': ['ghost', 60, 'shot', 1, 'orb:ki'],
  'Spirit Wave Punch': ['fighting', 75, 'melee', 0, 'punch:ki'],
  'Spirit Shotgun': ['ghost', 85, 'cone', 1, 'breath:ki'],
  'Rei Gun Charge': ['ghost', 0, 'power', 0, 'charge:ki'],
  'Spirit Gun Mega': ['ghost', 110, 'shot', 1, 'orb:ki'],
  // Shaman King
  'Amidamaru Slash': ['steel', 70, 'melee', 0, 'slash:ki'],
  'Over Soul Dash': ['ghost', 40, 'dash', 0, 'thrust:ki'],
  'Spirit Blade': ['ghost', 70, 'melee', 0, 'xslash:ki'],
  'Over Soul': ['ghost', 0, 'power', 0, 'charge:ki'],
  'Buddha Giri': ['steel', 120, 'flurry', 0, 'xslash:gold'],
  'Spirit Sword Strike': ['steel', 80, 'melee', 0, 'slash:gold'],
  'Spirit Phase': ['ghost', 90, 'burrow', 0, 'burst:gold'],
  'Hyper Buddha Giri': ['steel', 120, 'beam', 1, 'beam:gold'],
  'Legendary Left': ['dark', 65, 'melee', 0, 'punch:white'],
  'Zenki Spirit': ['ghost', 65, 'shot', 1, 'orb:shadow'],
  'Goki Spirit': ['ghost', 80, 'shot', 1, 'fire:blood'],
  'Shikigami Summon': ['dark', 0, 'power', 0, 'charge:violet'],
  'Zenki and Goki': ['ghost', 110, 'rain', 1, 'dark:violet'],
  // JoJo's Bizarre Adventure
  'Ora Ora Rush': ['fighting', 45, 'flurry', 0, 'punch:violet'],
  'Star Finger': ['fighting', 70, 'melee', 0, 'thrust:violet'],
  'Star Platinum Punch': ['psychic', 80, 'melee', 0, 'punch:violet'],
  'Star Platinum: The World': ['psychic', 0, 'power', 0, 'charge:violet'],
  'ORA ORA ORA!': ['fighting', 110, 'flurry', 0, 'punch:violet'],
  'Vampire Drain': ['dark', 60, 'melee', 0, 'claw:blood', 0, 0, 1],
  'Knife Throw': ['psychic', 70, 'shot', 0, 'lance:white'],
  'The World Punch': ['dark', 75, 'melee', 0, 'punch:gold'],
  'ZA WARUDO': ['psychic', 0, 'power', 0, 'charge:gold'],
  'Road Roller Da!': ['dark', 110, 'air', 0, 'slam:gold'],
  // Saint Seiya
  'Pegasus Meteor Fist': ['fighting', 45, 'multi', 1, 'orb:ki'],
  'Pegasus Wing Strike': ['flying', 60, 'melee', 0, 'slash:ki'],
  'Pegasus Rolling Crash': ['fighting', 85, 'dash', 0, 'spin:ki'],
  'Burning Cosmo': ['fighting', 0, 'power', 0, 'charge:gold'],
  'Pegasus Comet Fist': ['fighting', 120, 'shot', 1, 'orb:gold'],
  'Diamond Dust': ['ice', 55, 'cone', 1, 'breath:ice', 3, 10],
  'Kholodnyi Smerch': ['fighting', 75, 'melee', 0, 'spin:ice'],
  'Aurora Thunder Attack': ['ice', 90, 'beam', 1, 'beam:ice', 3, 10],
  'Absolute Zero Cosmo': ['ice', 0, 'power', 0, 'charge:ice'],
  'Aurora Execution': ['ice', 110, 'beam', 1, 'beam:ice'],
  // Rurouni Kenshin
  'Shinsoku Dash': ['normal', 40, 'dash', 0, 'thrust:white'],
  'Battojutsu': ['steel', 70, 'melee', 0, 'slash:white'],
  'Ryushosen': ['flying', 60, 'melee', 0, 'upper:white'],
  'Hiten Mitsurugi Ryu': ['flying', 0, 'haste', 0, 'charge:white'],
  'Kuzu-Ryusen': ['steel', 110, 'flurry', 0, 'xslash:white'],
  // Bobobo-bo Bo-bobo
  'Nose Hair Whip': ['grass', 45, 'hook', 0, 'thrust:earth'],
  'Nose Hair Fist': ['normal', 80, 'melee', 0, 'punch:gold'],
  'Absurd Shout': ['normal', 90, 'cone', 1, 'breath:pink'],
  'Hajike Power': ['normal', 0, 'power', 0, 'charge:pink'],
  'Super Nose Hair Barrage': ['normal', 150, 'flurry', 0, 'punch:gold'],
  'Patch Spin': ['normal', 50, 'melee', 0, 'spin:gold'],
  'Don Patch Slaps': ['normal', 45, 'flurry', 0, 'hit:gold'],
  'Fire Patch Punch': ['fire', 60, 'melee', 0, 'punch:fire', 4, 10],
  'Angry Patch': ['normal', 0, 'power', 0, 'charge:red'],
  'Leek Sword Rampage': ['fire', 120, 'flurry', 0, 'xslash:green'],
  // Pyuu to Fuku! Jaguar
  'Recorder Note': ['normal', 40, 'shot', 1, 'orb:volt'],
  'Gari Gari Confusion': ['psychic', 50, 'shot', 1, 'orb:pink'],
  'Recorder Blast': ['normal', 90, 'beam', 1, 'beam:volt'],
  'Fue Focus': ['psychic', 0, 'power', 0, 'charge:pink'],
  'Recorder Concert': ['normal', 140, 'nova', 1, 'burst:volt'],
  // Ninku
  'Air Bullet': ['flying', 40, 'shot', 1, 'orb:wind'],
  'Ninku Kicks': ['fighting', 60, 'flurry', 0, 'flurry:wind'],
  'Wind Blade': ['flying', 75, 'shot', 1, 'disc:wind'],
  'Wind Ninku': ['flying', 0, 'haste', 0, 'charge:wind'],
  'Kuuha Tornado': ['flying', 110, 'rain', 1, 'twist:wind'],
  // Gintama
  'Bokuto Strike': ['normal', 70, 'melee', 0, 'slash:white'],
  'Shiroyasha Punch': ['fighting', 75, 'melee', 0, 'punch:white'],
  'Lake Toya Cleave': ['normal', 75, 'melee', 0, 'xslash:white'],
  'Strawberry Milk': ['normal', 0, 'power', 0, 'charge:pink'],
  'Shiroyasha': ['normal', 120, 'flurry', 0, 'xslash:white'],
  'Yato Punch': ['fighting', 60, 'melee', 0, 'punch:red'],
  'Umbrella Gun': ['normal', 60, 'shot', 0, 'bolt:white'],
  'Sadaharu Charge': ['fighting', 100, 'dash', 0, 'punch:white'],
  'Sukonbu Snack': ['normal', 0, 'power', 0, 'charge:red'],
  'Yato Rampage': ['fighting', 120, 'flurry', 0, 'punch:red'],
  // Sakigake!! Otokojuku
  'Otokojuku Strike': ['fighting', 70, 'melee', 0, 'punch:white'],
  'Fire Fist': ['fire', 75, 'melee', 0, 'punch:fire', 4, 10],
  'Headmaster Rush': ['fighting', 100, 'dash', 0, 'punch:fire'],
  'Headmaster\'s Roar': ['normal', 0, 'power', 0, 'charge:fire'],
  'Fire Dragon Ki': ['fire', 120, 'beam', 1, 'beam:fire'],
  'Katana Draw': ['steel', 70, 'melee', 0, 'slash:white'],
  'Juku Fist': ['fighting', 75, 'melee', 0, 'punch:white'],
  'Iai Dash': ['steel', 100, 'dash', 0, 'thrust:white'],
  'Bushido Focus': ['normal', 0, 'power', 0, 'charge:white'],
  'Flying Dragon Slash': ['steel', 150, 'flurry', 0, 'xslash:ki'],
  // Black Cat
  'Hades Shot': ['steel', 65, 'shot', 1, 'bolt:gold'],
  'Reflect Shot': ['dark', 80, 'shot', 1, 'bolt:white'],
  'Railgun': ['steel', 80, 'shot', 1, 'orb:volt'],
  'Cat\'s Agility': ['dark', 0, 'power', 0, 'charge:gold'],
  'Burst Railgun': ['steel', 140, 'beam', 1, 'beam:volt'],
  'Briefcase Gun': ['steel', 50, 'shot', 1, 'bolt:white'],
  'Briefcase Bash': ['steel', 80, 'melee', 0, 'punch:white'],
  'Vision Eye Shot': ['psychic', 80, 'shot', 1, 'orb:ki'],
  'Briefcase Shield': ['steel', 0, 'guard', 0, 'burst:white'],
  'Vision Eye Barrage': ['psychic', 110, 'rain', 1, 'pop:ki'],
  'Hair Blade': ['steel', 50, 'melee', 0, 'slash:gold'],
  'Nano Feather Shot': ['fairy', 50, 'shot', 1, 'disc:gold', 0, 0, 1],
  'Nano Fist': ['steel', 80, 'melee', 0, 'punch:white'],
  'Nano Wings': ['steel', 0, 'haste', 0, 'charge:gold'],
  'Nano Blade Storm': ['steel', 120, 'flurry', 0, 'xslash:gold'],
  // Busou Renkin
  'Sunlight Heart': ['steel', 50, 'melee', 0, 'thrust:gold'],
  'Lance Spark': ['electric', 65, 'melee', 0, 'thrust:volt', 1, 30],
  'Energy Burst Charge': ['steel', 100, 'dash', 0, 'thrust:gold'],
  'Buso Renkin!': ['normal', 0, 'power', 0, 'charge:gold'],
  'Sunlight Heart Plus': ['steel', 150, 'dash', 0, 'pop:gold'],
  // Majin Tantei Nogami Neuro
  'Demon Claw': ['dark', 60, 'melee', 0, 'claw:green'],
  'Evil Script': ['psychic', 70, 'shot', 1, 'orb:green'],
  'Demon Eye': ['dark', 80, 'shot', 1, 'bolt:violet'],
  'Feast of Mysteries': ['dark', 0, 'power', 0, 'charge:green'],
  'Demonic Tool 777': ['dark', 110, 'nova', 1, 'dark:green'],
  // Houshin Engi
  'Dashinben Gust': ['flying', 40, 'shot', 1, 'orb:wind'],
  'Sage Beam': ['psychic', 65, 'shot', 1, 'bolt:ki'],
  'Sage\'s Strategy': ['psychic', 0, 'power', 0, 'charge:wind'],
  'Taikyoku Zu': ['psychic', 110, 'nova', 1, 'burst:gold'],
  // Taizo Mote King Saga
  'Taizo Tackle': ['normal', 40, 'melee', 0, 'punch:white'],
  'Popular Headbutt': ['normal', 70, 'melee', 0, 'punch:pink'],
  'Love Confession Shout': ['normal', 90, 'cone', 1, 'breath:pink'],
  'Mote Mote Mode': ['normal', 0, 'power', 0, 'charge:pink'],
  'Heartbreak Charge': ['normal', 120, 'dash', 0, 'pop:pink'],
  // Jigoku Sensei Nube
  'Snow Breath': ['ice', 40, 'cone', 1, 'breath:ice', 3, 10],
  'Icicle Shot': ['ice', 60, 'shot', 1, 'lance:ice'],
  'Spirit Wind': ['ghost', 60, 'shot', 1, 'orb:ghost'],
  'Snow Woman\'s Chill': ['ice', 0, 'power', 0, 'charge:ice'],
  'Snow Woman\'s Blizzard': ['ice', 110, 'rain', 1, 'twist:ice'],
  // Death Note
  'Toy Robot': ['psychic', 50, 'shot', 1, 'bolt:white'],
  'Deduction': ['psychic', 80, 'shot', 1, 'orb:ki'],
  'Toy Scatter': ['normal', 60, 'cone', 1, 'breath:white'],
  'Finger Puppet Shield': ['psychic', 0, 'guard', 0, 'burst:white'],
  'Checkmate': ['psychic', 120, 'rain', 1, 'strike:white'],
  // Yu-Gi-Oh!
  'Dragon\'s Breath': ['dragon', 60, 'shot', 1, 'fire:ki'],
  'White Lightning': ['dragon', 85, 'shot', 1, 'orb:ki'],
  'Crush Card Virus': ['normal', 60, 'cone', 1, 'breath:violet', 5, 30],
  'Kaiba Corp. Power': ['dark', 0, 'power', 0, 'charge:ki'],
  'Burst Stream of Destruction': ['dragon', 150, 'beam', 1, 'beam:ki'],
  'Dark Magic Bolt': ['psychic', 65, 'shot', 1, 'orb:violet'],
  'Swords of Revealing Light': ['dark', 80, 'shot', 1, 'lance:gold'],
  'Dark Magic Attack': ['psychic', 90, 'beam', 1, 'beam:violet'],
  'Heart of the Cards': ['psychic', 0, 'power', 0, 'charge:gold'],
  'Exodia Obliterate': ['psychic', 110, 'beam', 1, 'beam:gold'],
  // Sonic the Hedgehog
  'Homing Attack': ['normal', 40, 'dash', 0, 'spin:ki'],
  'Spin Attack': ['normal', 50, 'melee', 0, 'spin:ki'],
  'Sonic Wind': ['flying', 75, 'shot', 1, 'disc:ki'],
  'Super Peel Out': ['psychic', 0, 'haste', 0, 'charge:ki'],
  'Light Speed Attack': ['normal', 150, 'dash', 0, 'spin:gold'],
  'Chaos Spear': ['psychic', 70, 'shot', 1, 'lance:gold'],
  'Shadow Spin': ['dark', 75, 'melee', 0, 'spin:red'],
  'Chaos Control': ['psychic', 0, 'haste', 0, 'warpout:gold'],
  'Chaos Blast': ['psychic', 140, 'nova', 1, 'dark:red'],
  'Knuckle Punch': ['fighting', 75, 'melee', 0, 'punch:earth'],
  'Burrow': ['ground', 80, 'burrow', 0, 'slam:earth'],
  'Hammer Punch': ['fighting', 100, 'leap', 0, 'slam:earth'],
  'Maximum Heat': ['fighting', 0, 'power', 0, 'charge:red'],
  'Ground Shaker': ['ground', 110, 'nova', 0, 'slam:earth'],
  'Dummy Ring Bomb': ['steel', 40, 'shot', 1, 'orb:gold'],
  'Air Blast': ['flying', 75, 'shot', 1, 'orb:wind'],
  'Arm Cannon': ['steel', 80, 'shot', 1, 'bolt:gold'],
  'Flight Boost': ['flying', 0, 'haste', 0, 'charge:wind'],
  'Tornado Bombardment': ['steel', 110, 'rain', 1, 'pop:fire'],
  'Heart Kiss': ['fairy', 50, 'shot', 1, 'orb:rose', 0, 0, 1],
  'Piko Piko Hammer': ['steel', 80, 'melee', 0, 'slam:rose'],
  'Hammer Spin': ['fairy', 90, 'dash', 0, 'spin:rose'],
  'Love Power': ['normal', 0, 'power', 0, 'charge:rose'],
  'Giant Piko Hammer': ['steel', 150, 'air', 0, 'slam:rose'],
  'Cheese Attack': ['fairy', 40, 'shot', 1, 'orb:ki'],
  'Flutter Breeze': ['normal', 60, 'cone', 1, 'breath:white'],
  'Sweet Glow': ['fairy', 80, 'cone', 1, 'breath:rose'],
  'Chao Heal': ['normal', 0, 'heal', 0, 'charge:green'],
  'Chao Bomb': ['fairy', 110, 'rain', 1, 'pop:rose'],
  'Shadow Hunt': ['dark', 60, 'blink', 0, 'warpin:violet'],
  'Screw Kick': ['flying', 60, 'melee', 0, 'spin:violet'],
  'Spiral Drill Kick': ['dark', 70, 'melee', 0, 'thrust:violet'],
  'Treasure Hunt': ['dark', 0, 'power', 0, 'charge:gold'],
  'Black Wave': ['dark', 110, 'cone', 1, 'breath:shadow'],
  'Egg Laser': ['steel', 65, 'shot', 1, 'bolt:red'],
  'Egg Claw': ['dark', 60, 'melee', 0, 'claw:red'],
  'Egg Missile': ['steel', 80, 'shot', 1, 'fire:fire'],
  'Evil Genius': ['dark', 0, 'power', 0, 'charge:red'],
  'Death Egg Laser': ['steel', 140, 'beam', 1, 'beam:red'],
  'Water Shot': ['water', 40, 'shot', 1, 'orb:aqua'],
  'Chaos Flood': ['water', 80, 'shot', 1, 'fire:aqua'],
  'Liquid Lunge': ['water', 90, 'dash', 0, 'thrust:aqua'],
  'Puddle Form': ['water', 0, 'guard', 0, 'burst:aqua'],
  'Perfect Chaos Tsunami': ['water', 110, 'erupt', 1, 'pillar:aqua'],
  'Gamma Laser': ['steel', 65, 'shot', 1, 'bolt:red'],
  'Flame Cannon': ['fire', 90, 'beam', 1, 'beam:fire', 4, 10],
  'Homing Missile': ['steel', 80, 'shot', 1, 'fire:fire'],
  'Armor Up': ['steel', 0, 'guard', 0, 'burst:red'],
  'Full Lock-On Barrage': ['steel', 140, 'rain', 1, 'pop:red'],
  'Copy Punch': ['steel', 50, 'melee', 0, 'punch:white'],
  'Gizoid Burst': ['normal', 60, 'cone', 1, 'breath:gold'],
  'Chaos Copy': ['normal', 80, 'shot', 1, 'orb:gold'],
  'Learn Skill': ['normal', 0, 'power', 0, 'charge:gold'],
  'Final Gizoid Cannon': ['normal', 120, 'beam', 1, 'beam:gold'],
  // Mega Man
  'Mega Buster': ['steel', 50, 'shot', 1, 'orb:volt'],
  'Atomic Fire': ['fire', 70, 'shot', 1, 'fire:fire', 4, 10],
  'Charge Shot': ['steel', 80, 'shot', 1, 'orb:lime'],
  'Leaf Shield': ['grass', 0, 'guard', 0, 'burst:green'],
  'Full Charge Buster': ['steel', 140, 'shot', 1, 'orb:lime'],
  'Z-Saber': ['steel', 70, 'melee', 0, 'slash:green'],
  'Dash Slash': ['steel', 40, 'dash', 0, 'thrust:green'],
  'Z-Buster': ['steel', 80, 'shot', 1, 'bolt:green'],
  'Overdrive': ['normal', 0, 'power', 0, 'charge:green'],
  'Rakuhouha': ['steel', 110, 'nova', 1, 'burst:green'],
  'Proto Buster': ['steel', 65, 'shot', 1, 'orb:red'],
  'Proto Charge Shot': ['fighting', 80, 'shot', 1, 'orb:red'],
  'Proto Strike': ['steel', 80, 'shot', 1, 'orb:red'],
  'Proto Shield': ['steel', 0, 'guard', 0, 'burst:red'],
  'Big Bang Strike': ['steel', 140, 'beam', 1, 'beam:red'],
  'Bass Buster': ['steel', 65, 'shot', 1, 'orb:violet'],
  'Dark Buster': ['dark', 80, 'shot', 1, 'bolt:violet'],
  'Air Dash Kick': ['steel', 80, 'dash', 0, 'thrust:violet'],
  'Treble Boost': ['dark', 0, 'power', 0, 'charge:violet'],
  'Darkness Overdrive': ['dark', 140, 'nova', 1, 'dark:violet'],
  'Duo Dash': ['steel', 40, 'dash', 0, 'punch:ki'],
  'Giant Fist': ['fighting', 75, 'melee', 0, 'punch:ki'],
  'Duo Hammer': ['steel', 80, 'melee', 0, 'slam:ki'],
  'Evil Energy Purge': ['fighting', 0, 'power', 0, 'charge:ki'],
  'Cosmic Fist': ['steel', 120, 'flurry', 0, 'punch:ki'],
  // Street Fighter Alpha 3
  'Hadouken': ['fighting', 60, 'shot', 1, 'orb:ki'],
  'Shoryuken': ['fighting', 85, 'dash', 0, 'upper:ki'],
  'Tatsumaki Senpukyaku': ['fighting', 60, 'flurry', 0, 'spin:white'],
  'Denjin Charge': ['normal', 0, 'power', 0, 'charge:volt'],
  'Shinku Hadouken': ['fighting', 120, 'beam', 1, 'beam:ki'],
  'Hyakuretsukyaku': ['fighting', 60, 'flurry', 0, 'flurry:ki'],
  'Kikoken': ['fighting', 80, 'shot', 1, 'orb:ki'],
  'Spinning Bird Kick': ['normal', 50, 'melee', 0, 'spin:ki'],
  'Hazanshu': ['fighting', 120, 'leap', 0, 'slam:ki'],
  'Kikosho': ['fighting', 130, 'nova', 1, 'burst:ki'],
  'Ryusenkyaku': ['fire', 75, 'melee', 0, 'slam:fire', 4, 10],
  'Flaming Shoryuken': ['fire', 85, 'dash', 0, 'upper:fire', 4, 10],
  'Heated Up': ['fighting', 0, 'power', 0, 'charge:fire'],
  'Shinryuken': ['fire', 120, 'nova', 0, 'pillar:fire'],
  'Gou Hadouken': ['fighting', 80, 'shot', 1, 'orb:red'],
  'Zanku Hadouken': ['dark', 80, 'shot', 1, 'fire:red'],
  'Gou Shoryuken': ['fighting', 85, 'dash', 0, 'upper:red'],
  'Satsui no Hado': ['dark', 0, 'power', 0, 'charge:dark'],
  'Shun Goku Satsu': ['dark', 120, 'dash', 0, 'dark:dark'],
  'Tiger Shot': ['fighting', 80, 'shot', 1, 'fire:gold'],
  'Tiger Knee': ['fighting', 75, 'melee', 0, 'thrust:gold'],
  'Tiger Uppercut': ['fighting', 85, 'dash', 0, 'upper:gold'],
  'Tiger Spirit': ['fighting', 0, 'power', 0, 'charge:gold'],
  'Tiger Genocide': ['fighting', 130, 'flurry', 0, 'upper:gold'],
  'Psycho Shot': ['psychic', 70, 'shot', 1, 'orb:violet'],
  'Psycho Crusher': ['psychic', 80, 'dash', 1, 'spin:violet'],
  'Head Press': ['dark', 80, 'leap', 0, 'slam:violet'],
  'Psycho Power': ['psychic', 0, 'power', 0, 'charge:violet'],
  'Final Psycho Crusher': ['psychic', 140, 'dash', 1, 'spin:violet'],
  'Hayagake': ['dark', 60, 'blink', 0, 'warpin:white'],
  'Bushin Senpukyaku': ['fighting', 60, 'flurry', 0, 'spin:white'],
  'Houzantou': ['dark', 70, 'melee', 0, 'slash:white'],
  'Bushin Speed': ['psychic', 0, 'haste', 0, 'charge:white'],
  'Bushin Hassoken': ['fighting', 120, 'flurry', 0, 'punch:gold'],
  'Spiral Arrow': ['fighting', 60, 'dash', 0, 'spin:ki'],
  'Cannon Spike': ['flying', 60, 'melee', 0, 'upper:ki'],
  'Hooligan Combination': ['fighting', 100, 'leap', 0, 'slam:ki'],
  'Delta Red Training': ['psychic', 0, 'haste', 0, 'charge:red'],
  'Killer Bee Assault': ['fighting', 130, 'dash', 0, 'thrust:ki'],
  'Double Lariat': ['fighting', 70, 'melee', 0, 'spin:red'],
  'Flying Body Splash': ['normal', 85, 'leap', 0, 'slam:earth'],
  'Banishing Flat': ['fighting', 100, 'dash', 0, 'punch:green'],
  'Red Cyclone Spirit': ['fighting', 0, 'power', 0, 'charge:red'],
  'Final Atomic Buster': ['fighting', 120, 'air', 0, 'slam:red'],
  'Yoga Fire': ['fire', 40, 'shot', 1, 'fire:fire', 4, 10],
  'Yoga Teleport': ['psychic', 50, 'blink', 1, 'warpin:fire'],
  'Yoga Flame': ['fire', 90, 'cone', 1, 'breath:fire', 4, 30],
  'Yoga Meditation': ['psychic', 0, 'power', 0, 'charge:fire'],
  'Yoga Inferno': ['fire', 110, 'beam', 1, 'beam:fire'],
  'Shunpukyaku': ['fighting', 60, 'flurry', 0, 'spin:rose'],
  'Shououken': ['fighting', 85, 'dash', 0, 'upper:rose'],
  'Sakura Spirit': ['normal', 0, 'power', 0, 'charge:rose'],
  'Midare Zakura': ['fighting', 110, 'flurry', 0, 'upper:rose'],
  'Claw Slash': ['steel', 50, 'melee', 0, 'claw:white'],
  'Rolling Crystal Flash': ['dark', 70, 'melee', 0, 'spin:white'],
  'Flying Barcelona Attack': ['steel', 70, 'leap', 0, 'claw:white'],
  'Beauty and the Mask': ['dark', 0, 'power', 0, 'charge:rose'],
  'Bloody High Claw': ['dark', 110, 'dash', 0, 'claw:blood'],
  'Rapid Jabs': ['fighting', 45, 'flurry', 0, 'punch:white'],
  'Turn Punch': ['dark', 50, 'melee', 0, 'punch:red'],
  'Dash Straight': ['fighting', 100, 'dash', 0, 'punch:red'],
  'Boxer\'s Grit': ['fighting', 0, 'power', 0, 'charge:red'],
  'Gigaton Blow': ['fighting', 120, 'dash', 0, 'pop:red'],
  'Electric Thunder': ['electric', 65, 'nova', 1, 'burst:volt', 1, 30],
  'Rolling Attack': ['normal', 70, 'dash', 0, 'spin:green'],
  'Jungle Claw': ['normal', 40, 'melee', 0, 'claw:green'],
  'Wild Charge-Up': ['electric', 0, 'power', 0, 'charge:volt'],
  'Ground Shave Roll': ['electric', 120, 'dash', 0, 'spin:volt'],
  'Hundred Hand Slap': ['fighting', 45, 'flurry', 0, 'punch:white'],
  'Super Sumo Splash': ['normal', 85, 'leap', 0, 'slam:earth'],
  'Sumo Headbutt': ['normal', 70, 'melee', 0, 'punch:white'],
  'Shiko Stomp': ['fighting', 0, 'power', 0, 'charge:earth'],
  'Oni Musou': ['fighting', 120, 'dash', 0, 'punch:red'],
  'Soul Spark': ['psychic', 50, 'shot', 1, 'orb:violet'],
  'Soul Satellite': ['ghost', 65, 'shot', 1, 'orb:ghost'],
  'Soul Spiral': ['psychic', 90, 'beam', 1, 'beam:violet'],
  'Soul Illusion': ['psychic', 0, 'power', 0, 'charge:violet'],
  'Aura Soul Spark': ['psychic', 110, 'shot', 1, 'orb:violet'],
  'Hyakurenko': ['fighting', 45, 'flurry', 0, 'punch:white'],
  'Gekiro': ['poison', 70, 'melee', 0, 'upper:toxic', 5, 10],
  'Jasen': ['poison', 80, 'melee', 0, 'spin:toxic', 5, 30],
  'Mantis Style': ['normal', 0, 'power', 0, 'charge:toxic'],
  'Zetsuei': ['poison', 120, 'dash', 0, 'thrust:toxic', 5, 30],
  'Stinger': ['steel', 45, 'multi', 0, 'lance:white'],
  'Patriot Circle': ['steel', 70, 'melee', 0, 'spin:white'],
  'Mekong Delta Attack': ['fighting', 75, 'melee', 0, 'punch:white'],
  'Military Drill': ['normal', 0, 'power', 0, 'charge:gold'],
  'Take No Prisoner': ['steel', 120, 'rain', 1, 'pop:fire'],
  'Bad Stone': ['rock', 60, 'shot', 0, 'orb:earth'],
  'Jab Combo': ['fighting', 45, 'flurry', 0, 'punch:white'],
  'Criminal Upper': ['fighting', 85, 'dash', 0, 'upper:wind'],
  'Prison Break': ['normal', 0, 'power', 0, 'charge:white'],
  'Final Destruction': ['fighting', 120, 'flurry', 0, 'punch:gold'],
  'Gadouken': ['fighting', 80, 'shot', 1, 'orb:rose'],
  'Dankukyaku': ['fighting', 100, 'leap', 0, 'slam:rose'],
  'Koryuken': ['fighting', 85, 'dash', 0, 'upper:rose'],
  'Taunt': ['normal', 0, 'power', 0, 'charge:rose'],
  'Hissho Buraiken': ['fighting', 120, 'flurry', 0, 'punch:rose'],
  'Senkyu Kyaku': ['fighting', 60, 'flurry', 0, 'spin:ki'],
  'Cannon Strike': ['fighting', 100, 'leap', 0, 'slam:ki'],
  'Doll Programming': ['psychic', 0, 'haste', 0, 'charge:violet'],
  'Psycho Streak': ['psychic', 130, 'dash', 1, 'spin:violet'],
  'Doll Kicks': ['fighting', 45, 'flurry', 0, 'flurry:violet'],
  'Psycho Bolt': ['psychic', 65, 'shot', 1, 'bolt:violet'],
  'Rising Spike': ['fighting', 85, 'dash', 0, 'upper:violet'],
  'Killer Bee Spin': ['fighting', 120, 'dash', 0, 'spin:violet'],
  'Sonic Boom': ['normal', 80, 'shot', 1, 'disc:ki'],
  'Spinning Back Knuckle': ['fighting', 60, 'flurry', 0, 'punch:white'],
  'Somersault Shell': ['fighting', 75, 'melee', 0, 'upper:ki'],
  'Air Force Discipline': ['normal', 0, 'power', 0, 'charge:ki'],
  'Sonic Break': ['normal', 130, 'shot', 1, 'disc:ki'],
  'Guren Ken': ['fighting', 60, 'melee', 0, 'punch:gold'],
  'Ohoho Laugh': ['fairy', 50, 'shot', 1, 'orb:gold', 0, 0, 1],
  'Ressenha': ['fairy', 90, 'dash', 0, 'punch:gold'],
  'Kanzuki Pride': ['normal', 0, 'power', 0, 'charge:gold'],
  'Kanzuki Finale': ['fighting', 120, 'flurry', 0, 'punch:gold'],
  'Rising Jaguar': ['fighting', 60, 'flurry', 0, 'upper:gold'],
  'Jaguar Tooth': ['dark', 60, 'blink', 0, 'warpin:gold'],
  'Jaguar Kick': ['fighting', 100, 'leap', 0, 'slam:gold'],
  'Muay Thai God': ['dark', 0, 'power', 0, 'charge:gold'],
  'Jaguar Varied Assault': ['fighting', 130, 'flurry', 0, 'punch:gold'],
  'Bull Head': ['normal', 70, 'melee', 0, 'punch:white'],
  'Bandit Chain': ['dark', 65, 'hook', 0, 'thrust:white'],
  'Body Drop': ['normal', 85, 'leap', 0, 'slam:earth'],
  'Punk Rage': ['dark', 0, 'power', 0, 'charge:red'],
  'The Birdie': ['normal', 130, 'dash', 0, 'pop:red'],
  'Shooting Peach': ['fighting', 70, 'melee', 0, 'thrust:rose'],
  'Fan Kiss': ['fairy', 50, 'shot', 1, 'orb:rose', 0, 0, 1],
  'Flying Peach': ['fighting', 80, 'leap', 0, 'slam:rose'],
  'Mic Performance': ['normal', 0, 'power', 0, 'charge:rose'],
  'Rainbow Hip Rush': ['fighting', 120, 'air', 0, 'slam:rose'],
  'Jitte Slash': ['steel', 70, 'melee', 0, 'xslash:white'],
  'Daikyo Burning': ['fighting', 70, 'melee', 0, 'punch:fire'],
  'Butsumetsu Buster': ['steel', 80, 'melee', 0, 'slam:white'],
  'Samurai Armor': ['steel', 0, 'guard', 0, 'burst:red'],
  'Meido no Miyage': ['steel', 120, 'dash', 0, 'xslash:red'],
};

// XKIT: each fighter's four moves and, last, its Ultimate.
const XKIT = {
  20001: ['Ki Blast', 'Kamehameha', 'Meteor Combination', 'Kaio-ken', 'Spirit Bomb'], // Goku
  20002: ['Saiyan Strike', 'Galick Gun', 'Saiyan Rush', 'Saiyan Pride', 'Big Bang Attack'], // Vegeta
  20003: ['Shadow Clone Barrage', 'Shuriken', 'Rasengan', 'Shadow Clone Jutsu', 'Rasenshuriken'], // Naruto
  20004: ['Kusanagi', 'Fireball Jutsu', 'Chidori', 'Sharingan', 'Kirin'], // Sasuke
  20005: ['Gum-Gum Gatling', 'Gum-Gum Rocket', 'Armament Haki', 'Gum-Gum Axe', 'Gum-Gum Bazooka'], // Luffy
  20006: ['Zangetsu Slash', 'Flash Step', 'Getsuga Tensho', 'Bankai', 'Mugetsu'], // Ichigo
  20007: ['Homing Attack', 'Spin Attack', 'Sonic Wind', 'Super Peel Out', 'Light Speed Attack'], // Sonic
  20008: ['Homing Attack', 'Chaos Spear', 'Shadow Spin', 'Chaos Control', 'Chaos Blast'], // Shadow
  20009: ['Knuckle Punch', 'Burrow', 'Hammer Punch', 'Maximum Heat', 'Ground Shaker'], // Knuckles
  20010: ['Mega Buster', 'Atomic Fire', 'Charge Shot', 'Leaf Shield', 'Full Charge Buster'], // Mega Man
  20011: ['Z-Saber', 'Dash Slash', 'Z-Buster', 'Overdrive', 'Rakuhouha'], // Zero
  20012: ['Hadouken', 'Shoryuken', 'Tatsumaki Senpukyaku', 'Denjin Charge', 'Shinku Hadouken'], // Ryu
  20013: ['Hyakuretsukyaku', 'Kikoken', 'Spinning Bird Kick', 'Hazanshu', 'Kikosho'], // Chun-Li
  20014: ['Dragon Dash', 'Super Ki Blast', 'Dragon Fist', 'Super Saiyan', 'Super Kamehameha'], // SSJ Goku
  20015: ['Saiyan Strike', 'Galick Gun', 'Saiyan Rush', 'Super Saiyan', 'Final Flash'], // SSJ Vegeta
  20016: ['Masenko', 'Rising Knee', 'Ki Scatter', 'Hidden Potential', 'Father-Son Kamehameha'], // SSJ Gohan
  20017: ['Super Ki Blast', 'Lightning Rush', 'Masenko', 'Super Saiyan 2', 'One-Handed Kamehameha'], // SSJ2 Gohan
  20018: ['Rapid Kicks', 'Galactic Donut', 'Die Die Missile', 'Fusion Dance', 'Victory Cannon'], // Gotenks
  20019: ['Kamikaze Ghost', 'Rapid Kicks', 'Victory Uppercut', 'Super Saiyan', 'Super Ghost Kamikaze Attack'], // SSJ Gotenks
  20020: ['Death Beam', 'Death Saucer', 'Explosive Wave', 'Full Power', 'Death Ball'], // Frieza
  20021: ['Buu Slam', 'Angry Shout', 'Chocolate Beam', 'Regenerate', 'Planet Burst'], // Majin Buu
  20022: ['Stretch Arm', 'Light Grenade', 'Namekian Strike', 'Regeneration', 'Special Beam Cannon'], // Piccolo
  20023: ['Vegito Rush', 'Spirit Sword', 'Super Ki Blast', 'Potara Power', 'Final Kamehameha'], // Vegito
  20024: ['Headbutt Smash', 'Kiiin Run', 'N\'cha Cannon', 'Hoyoyo!', 'Earth Splitter'], // Arale
  20025: ['Caramel Claw', 'Mashirito Laser', 'Caramel Missile', 'Evil Scheme', 'Caramel Bomb Rain'], // Dr. Mashirito
  20026: ['Rocket Punch', 'Spark Shot', 'Caramel Cannon', 'Armor Plating', 'Mega Caramel Beam'], // Caramelman J
  20027: ['Hokuto Shinken', 'Tenha Kassatsu', 'Hokuto Rush', 'Battle Aura', 'Hokuto Hyakuretsu Ken'], // Kenshiro
  20028: ['Kokuoh Stomp', 'Hokuto Goshoha', 'Gouken Strike', 'Conqueror\'s Aura', 'Tenshou Hyakuretsu Ken'], // Raoh
  20029: ['Meat Chop', 'Flying Body Press', 'Lariat Rush', 'Kaji-Ba Power', 'Kinniku Buster'], // Kinnikuman
  20030: ['Gum-Gum Jet Pistol', 'Gum-Gum Jet Gatling', 'Gum-Gum Jet Stamp', 'Gear Second', 'Gum-Gum Jet Bazooka'], // Gear 2 Luffy
  20031: ['Thunder Ball', 'Rain Tempo', 'Thunderbolt Tempo', 'Mirage Tempo', 'Thunder Lance Tempo'], // Nami
  20032: ['Cool Ball', 'Cyclone Tempo', 'Thunder Charge', 'Mirage Tempo', 'Zeus Breeze Tempo'], // Nami (Perfect)
  20033: ['Oni Giri', 'Tatsumaki', 'Shishi Sonson', 'Three Sword Style', 'Asura'], // Zoro
  20034: ['Party Table Kick Course', 'Diable Jambe', 'Concasse', 'Black Leg Style', 'Hell Memories'], // Sanji
  20035: ['Dos Fleur Grab', 'Cuatro Fleur Clutch', 'Gigantesco Mano', 'Flower Bloom', 'Mil Fleur'], // Robin
  20036: ['Strong Right', 'Fresh Fire', 'Weapons Left', 'SUPER! Pose', 'Radical Beam'], // Franky
  20037: ['Police Baton', 'Ryotsu Punch', 'Flying Tackle', 'Get-Rich Scheme', 'Ryo-san Rampage'], // Ryotsu
  20038: ['Chakra Claws', 'Nine-Tails Swipe', 'Fox Rush', 'Nine-Tails Chakra', 'Tailed Beast Bomb'], // Kyubi Naruto
  20039: ['Kunai Slash', 'Lightning Hound', 'Raikiri', 'Sharingan Copy', 'Kamui'], // Kakashi
  20040: ['Cherry Blossom Punch', 'Tsutenkyaku', 'Chakra Rush', 'Mystical Palm', 'Cherry Blossom Impact'], // Sakura
  20041: ['Zabimaru', 'Zabimaru Whip', 'Hikotsu Taiho', 'Bankai: Hihio Zabimaru', 'Higa Zekko'], // Renji
  20042: ['Sode no Shirayuki', 'Hakuren', 'Sokatsui', 'Reiatsu Focus', 'Tsukishiro'], // Rukia
  20043: ['Hyorinmaru', 'Hyoryu Senbi', 'Ice Dragon', 'Bankai: Daiguren', 'Hyoten Hyakkaso'], // Hitsugaya
  20044: ['Brazo Derecha', 'El Directo', 'Diablo Punch', 'Brazo Derecha de Gigante', 'La Muerte'], // Chad
  20045: ['Cross Claw', 'Crown Clown Dash', 'Cross Grave', 'Innocence Activate', 'Sword of Exorcism'], // Allen
  20046: ['Dark Boots Kick', 'Mizuchi', 'Enbu Kirikaze', 'Dark Boots', 'Crystal Type'], // Lenalee
  20047: ['Fishing Rod Cast', 'Jajanken: Rock', 'Jajanken: Paper', 'Ten', 'Full-Power Jajanken'], // Gon
  20048: ['Narukami', 'Assassin Claw', 'Lightning Palm', 'Godspeed', 'Godspeed: Whirlwind'], // Killua
  20049: ['Flame Sword', 'Katana Slash', 'Fist of the Mortal Flame', 'Jagan Eye', 'Dragon of the Darkness Flame'], // Hiei
  20050: ['Rose Whip', 'Rose Petal Storm', 'Thorn Whip Lash', 'Demon Plant Seed', 'Ojigi Plant'], // Kurama
  20051: ['Spirit Gun', 'Spirit Wave Punch', 'Spirit Shotgun', 'Rei Gun Charge', 'Spirit Gun Mega'], // Yusuke
  20052: ['Over Soul Dash', 'Spirit Blade', 'Amidamaru Slash', 'Over Soul', 'Buddha Giri'], // Yoh
  20053: ['Spirit Blade', 'Spirit Sword Strike', 'Spirit Phase', 'Over Soul', 'Hyper Buddha Giri'], // Yoh (Spirit Sword)
  20054: ['Legendary Left', 'Zenki Spirit', 'Goki Spirit', 'Shikigami Summon', 'Zenki and Goki'], // Anna
  20055: ['Ora Ora Rush', 'Star Finger', 'Star Platinum Punch', 'Star Platinum: The World', 'ORA ORA ORA!'], // Jotaro
  20056: ['Vampire Drain', 'Knife Throw', 'The World Punch', 'ZA WARUDO', 'Road Roller Da!'], // DIO
  20057: ['Pegasus Meteor Fist', 'Pegasus Wing Strike', 'Pegasus Rolling Crash', 'Burning Cosmo', 'Pegasus Comet Fist'], // Seiya
  20058: ['Diamond Dust', 'Kholodnyi Smerch', 'Aurora Thunder Attack', 'Absolute Zero Cosmo', 'Aurora Execution'], // Hyoga
  20059: ['Shinsoku Dash', 'Battojutsu', 'Ryushosen', 'Hiten Mitsurugi Ryu', 'Kuzu-Ryusen'], // Kenshin
  20060: ['Nose Hair Whip', 'Nose Hair Fist', 'Absurd Shout', 'Hajike Power', 'Super Nose Hair Barrage'], // Bobobo
  20061: ['Patch Spin', 'Don Patch Slaps', 'Fire Patch Punch', 'Angry Patch', 'Leek Sword Rampage'], // Don Patch
  20062: ['Recorder Note', 'Recorder Blast', 'Gari Gari Confusion', 'Fue Focus', 'Recorder Concert'], // Jaguar
  20063: ['Air Bullet', 'Ninku Kicks', 'Wind Blade', 'Wind Ninku', 'Kuuha Tornado'], // Fuusuke
  20064: ['Bokuto Strike', 'Shiroyasha Punch', 'Lake Toya Cleave', 'Strawberry Milk', 'Shiroyasha'], // Gintoki
  20065: ['Yato Punch', 'Umbrella Gun', 'Sadaharu Charge', 'Sukonbu Snack', 'Yato Rampage'], // Kagura
  20066: ['Otokojuku Strike', 'Fire Fist', 'Headmaster Rush', 'Headmaster\'s Roar', 'Fire Dragon Ki'], // Heihachi
  20067: ['Katana Draw', 'Juku Fist', 'Iai Dash', 'Bushido Focus', 'Flying Dragon Slash'], // Momotaro
  20068: ['Hades Shot', 'Reflect Shot', 'Railgun', 'Cat\'s Agility', 'Burst Railgun'], // Train
  20069: ['Briefcase Gun', 'Briefcase Bash', 'Vision Eye Shot', 'Briefcase Shield', 'Vision Eye Barrage'], // Sven
  20070: ['Hair Blade', 'Nano Feather Shot', 'Nano Fist', 'Nano Wings', 'Nano Blade Storm'], // Eve
  20071: ['Sunlight Heart', 'Lance Spark', 'Energy Burst Charge', 'Buso Renkin!', 'Sunlight Heart Plus'], // Kazuki
  20072: ['Demon Claw', 'Demon Eye', 'Evil Script', 'Feast of Mysteries', 'Demonic Tool 777'], // Neuro
  20073: ['Dashinben Gust', 'Wind Blade', 'Sage Beam', 'Sage\'s Strategy', 'Taikyoku Zu'], // Taikoubou
  20074: ['Taizo Tackle', 'Popular Headbutt', 'Love Confession Shout', 'Mote Mote Mode', 'Heartbreak Charge'], // Taizo
  20075: ['Snow Breath', 'Icicle Shot', 'Spirit Wind', 'Snow Woman\'s Chill', 'Snow Woman\'s Blizzard'], // Yukime
  20076: ['Toy Robot', 'Deduction', 'Toy Scatter', 'Finger Puppet Shield', 'Checkmate'], // Near
  20077: ['Dragon\'s Breath', 'White Lightning', 'Crush Card Virus', 'Kaiba Corp. Power', 'Burst Stream of Destruction'], // Kaiba
  20078: ['Dark Magic Bolt', 'Swords of Revealing Light', 'Dark Magic Attack', 'Heart of the Cards', 'Exodia Obliterate'], // Yugi
  20079: ['Dummy Ring Bomb', 'Air Blast', 'Arm Cannon', 'Flight Boost', 'Tornado Bombardment'], // Tails
  20080: ['Heart Kiss', 'Piko Piko Hammer', 'Hammer Spin', 'Love Power', 'Giant Piko Hammer'], // Amy
  20081: ['Cheese Attack', 'Flutter Breeze', 'Sweet Glow', 'Chao Heal', 'Chao Bomb'], // Cream
  20082: ['Shadow Hunt', 'Screw Kick', 'Spiral Drill Kick', 'Treasure Hunt', 'Black Wave'], // Rouge
  20083: ['Egg Laser', 'Egg Claw', 'Egg Missile', 'Evil Genius', 'Death Egg Laser'], // Dr. Eggman
  20084: ['Water Shot', 'Liquid Lunge', 'Chaos Flood', 'Puddle Form', 'Perfect Chaos Tsunami'], // Chaos
  20085: ['Gamma Laser', 'Flame Cannon', 'Homing Missile', 'Armor Up', 'Full Lock-On Barrage'], // E-102 Gamma
  20086: ['Gizoid Burst', 'Copy Punch', 'Chaos Copy', 'Learn Skill', 'Final Gizoid Cannon'], // Emerl
  20087: ['Proto Buster', 'Proto Charge Shot', 'Proto Strike', 'Proto Shield', 'Big Bang Strike'], // Proto Man
  20088: ['Bass Buster', 'Dark Buster', 'Air Dash Kick', 'Treble Boost', 'Darkness Overdrive'], // Bass
  20089: ['Duo Dash', 'Giant Fist', 'Duo Hammer', 'Evil Energy Purge', 'Cosmic Fist'], // Duo
  20090: ['Hadouken', 'Ryusenkyaku', 'Flaming Shoryuken', 'Heated Up', 'Shinryuken'], // Ken
  20091: ['Gou Hadouken', 'Zanku Hadouken', 'Gou Shoryuken', 'Satsui no Hado', 'Shun Goku Satsu'], // Akuma
  20092: ['Tiger Shot', 'Tiger Knee', 'Tiger Uppercut', 'Tiger Spirit', 'Tiger Genocide'], // Sagat
  20093: ['Psycho Shot', 'Psycho Crusher', 'Head Press', 'Psycho Power', 'Final Psycho Crusher'], // M. Bison
  20094: ['Hayagake', 'Bushin Senpukyaku', 'Houzantou', 'Bushin Speed', 'Bushin Hassoken'], // Guy
  20095: ['Spiral Arrow', 'Cannon Spike', 'Hooligan Combination', 'Delta Red Training', 'Killer Bee Assault'], // Cammy
  20096: ['Double Lariat', 'Flying Body Splash', 'Banishing Flat', 'Red Cyclone Spirit', 'Final Atomic Buster'], // Zangief
  20097: ['Yoga Fire', 'Yoga Teleport', 'Yoga Flame', 'Yoga Meditation', 'Yoga Inferno'], // Dhalsim
  20098: ['Hadouken', 'Shunpukyaku', 'Shououken', 'Sakura Spirit', 'Midare Zakura'], // Sakura Kasugano
  20099: ['Claw Slash', 'Rolling Crystal Flash', 'Flying Barcelona Attack', 'Beauty and the Mask', 'Bloody High Claw'], // Vega
  20100: ['Rapid Jabs', 'Turn Punch', 'Dash Straight', 'Boxer\'s Grit', 'Gigaton Blow'], // Balrog
  20101: ['Electric Thunder', 'Rolling Attack', 'Jungle Claw', 'Wild Charge-Up', 'Ground Shave Roll'], // Blanka
  20102: ['Hundred Hand Slap', 'Super Sumo Splash', 'Sumo Headbutt', 'Shiko Stomp', 'Oni Musou'], // E. Honda
  20103: ['Soul Spark', 'Soul Satellite', 'Soul Spiral', 'Soul Illusion', 'Aura Soul Spark'], // Rose
  20104: ['Jasen', 'Hyakurenko', 'Gekiro', 'Mantis Style', 'Zetsuei'], // Gen
  20105: ['Stinger', 'Patriot Circle', 'Mekong Delta Attack', 'Military Drill', 'Take No Prisoner'], // Rolento
  20106: ['Bad Stone', 'Jab Combo', 'Criminal Upper', 'Prison Break', 'Final Destruction'], // Cody
  20107: ['Gadouken', 'Dankukyaku', 'Koryuken', 'Taunt', 'Hissho Buraiken'], // Dan
  20108: ['Senkyu Kyaku', 'Psycho Shot', 'Cannon Strike', 'Doll Programming', 'Psycho Streak'], // Juli
  20109: ['Doll Kicks', 'Psycho Bolt', 'Rising Spike', 'Doll Programming', 'Killer Bee Spin'], // Juni
  20110: ['Sonic Boom', 'Spinning Back Knuckle', 'Somersault Shell', 'Air Force Discipline', 'Sonic Break'], // Charlie
  20111: ['Guren Ken', 'Ohoho Laugh', 'Ressenha', 'Kanzuki Pride', 'Kanzuki Finale'], // Karin
  20112: ['Rising Jaguar', 'Jaguar Tooth', 'Jaguar Kick', 'Muay Thai God', 'Jaguar Varied Assault'], // Adon
  20113: ['Bull Head', 'Bandit Chain', 'Body Drop', 'Punk Rage', 'The Birdie'], // Birdie
  20114: ['Shooting Peach', 'Fan Kiss', 'Flying Peach', 'Mic Performance', 'Rainbow Hip Rush'], // R. Mika
  20115: ['Jitte Slash', 'Daikyo Burning', 'Butsumetsu Buster', 'Samurai Armor', 'Meido no Miyage'], // Sodom
};
