#!/usr/bin/env python3
"""Build js/mdfx.js's table: which Mystery Dungeon effects each Pokemon move plays (v141).

PMD Origins keeps, for every move, which of the Mystery Dungeon games' effect pictures it plays and where: its
Data/Skill/<move>.json files (github.com/audinowho/DumpAsset). This reads those for the game's own moves, sorts each effect
by the part it plays, and writes a compact table between the MDFX markers of js/mdfx.js. IsleMon's table is made the same
way (its tools/pmdfx/build_mfx.py, which this is taken from). The pictures are not copied: the game loads them from the
same archive (Content/Particle and Content/Beam) as it does the move sounds.

Parts:
  c  cast: on the user as the move starts            t  travel: what a projectile flies as
  s  stream: what is shed or streams along the way   k  strike: where a close blow lands
  a  area: spread over what the move covers          x  explosion: at the heart of a blast, or where a shot bursts
  h  hit: on each Pokemon the move hits              b  beam: a beam's head, body and tail
  z  column: light or lightning dropped from the sky
BASIC below: what a basic attack of each type looks like, for which the archive has nothing of its own.
PICKS below: moves the archive has no effect for (93 of 380) or whose own suits this game's version of the move badly
(a move that is a beam here and a blow there), given one of the archive's other effects by hand.

Usage: python3 -I tools/build-mdfx.py DIR [--check]
DIR: a checkout of DumpAsset with Data/Skill, Content/Particle and Content/Beam. --check says what it would do, and writes
nothing.
"""
import json, os, re, struct, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_JS = os.path.join(ROOT, 'js', 'mdfx.js')
BEGIN, END = '/* MDFX:BEGIN */', '/* MDFX:END */'
ROLES = 'ctskaxhbz'
ALWAYS = ['Hit_Neutral', 'Hit_Super_Effective']  # the sparks every blow plays

# move: 'part:File/frame time[/first-last][/u][/dN][/hN][/vN], ...; ...' (u: behind the Pokemon; dN: always facing N;
# hN: N pixels off the ground; vN: rising N pixels a second, or falling)
# A pick replaces the parts it names; '-' for a part takes it away.
PICKS = {
    # what the archive gives these doesn't suit them here (a grey lump for ice, red rings for a mind, a hand on the user)
    'Ice Beam': 's:Ice_RSE/3,Ice_Shard_Hit_Sparkle/2;h:Ice_Shard_Hit/1',
    'Psychic': 's:Wave_Circle_Pink/2;a:-;h:Psycho_Shift_Hit/1',
    'Brick Break': 'c:-;k:Arm_Thrust/3;h:Rock_Smash/2',
    'Slash': 'c:-;k:Slash_Ranger/3',
    'Uproar': 's:Music_Notes_Uproar/4;a:-;c:Circle_Uproar_Yellow_Out/2;h:Circle_Uproar_Red_Out/2',
    'Judgment': 's:Healing_Wish_Projectile/3',
    'Water Shuriken': 't:Hydro_Cannon/3/0-1',
    'Smog': 't:Smoke_Purple/2;a:-;h:Smoke_Purple/2',
    'Frost Breath': 's:-;t:Mist_Ball/3;h:Ice_Shard_Hit/1',
    'Round': 't:Music_Notes/2;x:Circle_White_Out/2',
    'Bone Rush': 't:Bonemarang/2',
    'Jump Kick': 'a:Smoke_White/2;h:Print_Foot/3',
    'High Jump Kick': 'a:Smoke_White/2;h:Print_Foot/3',
    'Axe Kick': 'a:Smoke_White/2;h:Print_Foot/3',
    'Mega Kick': 'a:Smoke_White/2;h:Mega_Background_Yellow/3/u,Print_Foot/3',
    'Hyper Fang': 'h:Mega_Background_Yellow/3/u',
    'Supercell Slam': 'x:Charge_Beam_Hit/2',
    'Pursuit': 'c:Smoke_Black/2/u;k:Sucker_Punch_Hit/3',
    'Feint Attack': 'c:Smoke_Black/2;h:Sucker_Punch_Hit/3',
    'Zen Headbutt': 'c:Zen_Headbutt/1/u',
    'Calm Mind': 'c:Circle_Small_Pink_In/3,Psych_Up/2',
    'Future Sight': 's:Wave_Circle_Purple/2;h:Circle_Purple_Out/2',
    'Petal Dance': 's:Petal_Dance_Flower_Pink/3,Petal_Dance_Flower_Yellow/3',
    'Iron Tail': 'h:Wide_Slash/2',
    'Water Spout': 'c:-;a:Water_Column_Ranger/3',
    # it shows these on the user alone: something for whoever they hit
    'Facade': 'h:Brave_Bird_Hit/2',
    'Superpower': 'h:Crush_Grip_Hit/2',
    'Thrash': 'h:Brave_Bird_Hit/2',
    'Draining Kiss': 't:Captivate_Heart/4',
    'Rapid Spin': 'h:Gyro_Ball_Hit/2',
    'Gust': 't:Gust_Wind/2;h:Gust/1',
    'Strength': 'h:Crush_Grip_Hit/2',
    'Shadow Force': 'x:Shadow_Force_Front/1;h:Shadow_Force_Hit/2',
    'Retaliate': 'h:Close_Combat/2',
    'Eruption': 's:Eruption_Rocks/14/v320;a:Ember/3/h8',
    'Muddy Water': 't:Mud_Shot_Ball/2,Hydro_Cannon/3/0-1;a:-;h:Brine_Splashes/1',
    # Normal
    'Take Down': 'h:Brave_Bird_Hit/2',
    'Tackle': 'h:Puff_White/2',
    'Focus Energy': 'c:Stat_Red_Line/3,Stat_Red_Ring/3/u,Focus_Energy/3',
    'Body Slam': 'a:Smoke_White/2;h:Brave_Bird_Hit/2',
    'Quick Attack': 'c:Circle_White_Out/2/u;h:Bonemarang_Hit/2',
    'Headbutt': 'h:Bonemarang_Hit/2',
    'Pound': 'k:Feint_Hit/2',
    'Work Up': 'c:Stat_Red_Line/3,Stat_Red_Ring/3/u,Emote_Angry/3',
    'Slam': 'h:Crush_Grip_Hit/2',
    'Double Team': 'c:Copycat_Front/2,Circle_White_Out/2',
    'Secret Power': 't:Hidden_Power_Ball_RSE/1;h:Natural_Gift/1',
    'Tail Slap': 'k:Wide_Slash_Brown/2',
    'Tera Blast': 't:Healing_Wish_Projectile/3;h:Ice_Shard_Hit_Sparkle/3;x:Puff_White/2',
    'Multi-Attack': 'k:Slash/2',
    'Terrain Pulse': 't:Energy_Ball/2;h:Natural_Gift/1',
    'Tera Starstorm': 's:Swift_Star/3,Lucky_Chant_Star_Violet/2;h:Last_Resort_Front/1',
    # Fighting
    'Vital Throw': 'h:Vacuum_Wave/2',
    'Upper Hand': 'k:Force_Palm/3',
    'Body Press': 'a:Smoke_White/2;h:Crush_Grip_Hit/2',
    # Flying
    'Bounce': 'a:Smoke_White/2;h:Brave_Bird_Hit/2',
    'Peck': 'k:Fury_Attack/2',
    'Dual Wingbeat': 'k:Air_Slash_Slash/2;h:Feather/3',
    'Aeroblast': 's:Wave_Circle_White/2,Razor_Wind/2;c:Circle_Small_White_In/2;h:Gust_Blue/1',
    'Dragon Ascent': 'k:Dragon_Rush_Back/2/u,Dragon_Rush_Front/2;c:Gust_Green/1',
    'Acrobatics': 'k:Wide_Slash/2',
    'Sky Drop': 'a:Smoke_White/2;h:Brave_Bird_Hit/2',
    # Ground
    'Bulldoze': 'x:Earthquake_Ranger/3;a:Rock_Smash/2',
    'Earthquake': 'x:Earthquake_Ranger/3;a:Rock_Smash/2;h:-',
    'Stomping Tantrum': 'x:Earthquake_Ranger/3;a:Puff_Brown/3',
    'High Horsepower': 'x:Rock_Climb_Hit/2;a:Puff_Brown/3',
    'Precipice Blades': 's:Sticky_Brown_Back/3;h:Earth_Power_Front/1',
    'Headlong Rush': 'h:Rock_Climb_Hit/2;c:Dig/2',
    'Scorching Sands': 't:Sand_Tomb_Sand/3;h:Burned/2',
    # Rock
    'Meteor Beam': 's:Rock_Piece_Rotating/2,Power_Gem_Shot/1;c:Power_Gem_Charge/1;h:Power_Gem_Hit/2',
    # Bug
    'Pounce': 'a:Smoke_Green/2;h:Bug_Bite/1',
    'Silver Wind': 't:Gust_Wind/2;h:Heal_Block_Sparkle/2',
    'Skitter Smack': 'k:Fury_Cutter/2',
    # Ghost
    'Ominous Wind': 't:Grudge_Lights/2;h:Will_O_Wisp/2',
    # Steel
    'Autotomize': 'c:Rock_Polish/1,Stat_White_Line/2',
    'Steel Beam': 's:Metal_Burst_Hit/2,Mirror_Shot_Particle/2;c:Flash_Cannon_Sparkle_Gather/2;h:Mirror_Shot/1',
    'Gear Grind': 'k:Metal_Sound_Wave/2;h:Gyro_Ball_Hit/1',
    'Sunsteel Strike': 'c:Drought_Orb/2;h:Iron_Head/2',
    'Smart Strike': 'h:Iron_Head/2',
    'Double Iron Bash': 'k:Hammer_Arm_Fist/1;h:Iron_Head/1',
    'Spin Out': 'k:Gyro_Ball_Hit/1;h:Rock_Smash_Front/2',
    # Fire
    'Raging Fury': 'c:Rage/2;h:Weather_Ball_Fire/2',
    'V-create': 'c:Flare_Blitz_Charge_Back/2/u,Flare_Blitz_Charge_Front/2;h:Flare_Blitz_Hit_Back/2/u,Flare_Blitz_Hit_Front/2',
    'Fusion Flare': 's:Flamethrower_2/2;c:Fire_Spin_Back/1/u,Fire_Spin_Front/1;h:Eruption/2',
    'Blue Flare': 's:Aura_Sphere_Shot/2;c:Circle_Small_Blue_In/2;h:Will_O_Wisp/2',
    'Shell Trap': 's:Fire_Blast/2;h:Blast_Seed/3',
    'Mind Blown': 'x:Explosion/2;a:Blast_Seed/3',
    'Fire Lash': 'k:Wide_Slash_Brown/3;h:Weather_Ball_Fire_1/4',
    'Armor Cannon': 's:Weather_Ball_Fire_1/3;h:Eruption/2',
    # Water
    'Liquidation': 'c:Aqua_Tail_Wave/3/u;h:Dive/2',
    'Origin Pulse': 's:Me_First_Ball/2;h:Hydro_Cannon/4',
    # Grass
    'Petal Blizzard': 'c:Petal_Dance_Back/1/u,Petal_Dance_Front/1;a:Petal_Dance_Flower_Pink/3,Petal_Dance_Flower_Yellow/3',
    'Solar Blade': 'h:Power_Whip_Hit_Back/2/u,Power_Whip_Hit_Front/2',
    'Horn Leech': 'k:Needle_Arm_Hit/3;h:Absorb/2',
    'Branch Poke': 'h:Needle_Arm_Hit/3',
    'Grassy Glide': 'c:Grass_Clear/2;h:Vine_Whip_2/4',
    'Ivy Cudgel': 't:Leaf_Storm_Shot_Front/3;h:Leaf_Storm_Hit/1',
    # Electric
    'Supercell Slam': 'z:Lightning/3;x:Discharge/2',
    'Fusion Bolt': 't:Shock_Wave/2;h:Discharge_Hit/2',
    'Bolt Strike': 'c:Charge_Beam_Charge/1;h:Spark/3',
    'Plasma Fists': 'k:Feint_Hit/2;h:Spark/3',
    'Aura Wheel': 't:Shock_Wave/2;h:Charge_Beam_Hit/2',
    'Bolt Beak': 'k:Fury_Attack/2;h:Spark/3',
    'Double Shock': 'h:Discharge_Hit/2',
    # Psychic
    'Agility': 'c:Stat_Yellow_Line/2,Stat_Yellow_Ring/3/u',
    'Rest': 'c:Sleep_Z/9',
    'Extrasensory': 't:Confuse_Ray/2;h:Psycho_Shift_Hit/1',
    'Psystrike': 's:Psycho_Cut_Shot/2;c:Circle_Small_Purple_In/2;h:Psycho_Boost_Back/1/u,Psycho_Boost_Front/1',
    'Psychic Fangs': 'k:Fangs_Purple/4;h:Psycho_Shift_Hit/1',
    'Expanding Force': 't:Psych_Up/1;h:Psycho_Shift_Hit/1',
    'Psychic Noise': 't:Wave_Circle_Pink/2;h:Chatter/1',
    'Psyblade': 'k:Psycho_Cut_Cut/1;h:Psycho_Shift_Hit/1',
    # Ice
    'Powder Snow': 's:Hail/3,Icy_Wind_Particle/2',
    'Glaciate': 's:Icy_Wind/2;h:Ice_Shard_Hit/1',
    'Ice Spinner': 'k:Slash_Blue_RSE/3;h:Ice_Shard_Hit/1',
    'Ice Hammer': 'x:Ice_Shard_Hit/1;h:Ice_Fang_Hit/3',
    # Dragon
    'Dual Chop': 'k:Cross_Chop/2',
    'Breaking Swipe': 's:Slash_RSE/3;h:Crush_Grip_Hit/2',
    'Dragon Tail': 'k:Wide_Slash/2;h:Crush_Grip_Hit/2',
    'Roar of Time': 's:Roar_Of_Time_Cloud/2;c:Circle_Small_Blue_In/2;h:Roar_Of_Time/2',
    'Spacial Rend': 's:Spacial_Rend/2;c:Circle_Small_Pink_In/2;h:Spacial_Rend_Hit/1',
    'Eternabeam': 's:Dragon_Pulse_Ball/2;c:Circle_Small_Purple_In/2;h:Psycho_Boost_Back/1/u,Psycho_Boost_Front/1',
    'Dragon Energy': 's:Dragon_Pulse_Charge/1;h:Dragon_Pulse_Particle_Purple/5',
    'Scale Shot': 't:Dragon_Pulse_Particle_Purple/5;h:Dragon_Pulse_Particle_Red/3',
    'Glaive Rush': 'k:Dragon_Rush_Back/2/u,Dragon_Rush_Front/2',
    # Dark
    'Lash Out': 'k:Cut_Dark/2',
    'Jaw Lock': 'k:Crunch/2',
    'False Surrender': 'c:Smoke_Black/2/u;k:Sucker_Punch_Hit/3',
    # Fairy
    'Alluring Voice': 't:Captivate_Heart/3;s:Music_Notes/2;h:Charm/1',
    'Springtide Storm': 's:Captivate_Heart/3,Wave_Circle_Pink/2;h:Charm/1',
}

# Basic attacks (v143), one row a type in js/data.js's order, in the same words. t: a plain shot, s: the third one, which hits
# harder; h: what a plain shot breaks into, x: what the third one, near or far, does; k: a blow up close, and c what it sweeps round the one who
# strikes. Small and quick, so
# that a move still looks like more.
BASIC = {
    'Normal': 't:Swift_Star/4;s:Meteor_Mash_Star/4;h:Captivate_Sparkle/2;x:Puff_White/2/u;k:Scratch/2',
    'Fighting': 't:Aura_Sphere_Shoot/4/0-1;s:Aura_Sphere_Shot/3;h:Thief_Hit_Light/2;x:Force_Palm_Hit/3/u;k:Feint_Hit/2',
    'Flying': 't:Sonic_Boom/4;s:Razor_Wind/2;h:Thief_Hit_Light/2;x:Puff_White/2/u;k:Slash_Blue_RSE/3',
    'Poison': 't:Bubbles_Purple/4/1-4;s:Poison_Ball_Ranger/3;h:Bubbles_Purple/2/4-7;x:Puff_Purple/2/u;k:Fangs_Purple/3',
    'Ground': 't:Mud_Shot_Ball_Small/4/0-0;s:Mud_Shot_Ball/4/0-0;h:Mud_Shot_Ball_Small/3/1-5;x:Puff_Brown/2/u;k:Slash_Ranger/3',
    'Rock': 't:Rock_Piece_Rotating/3;s:Rock_Wrecker_Boulder/4/0-0;h:Rock_Climb_Piece/2/4-8;x:Puff_Brown/2/u;k:Slash_Ranger/3',
    'Bug': 't:Pin_Missile/4;s:Spike_Cannon/3;h:Vine_Whip_2/3;x:Puff_Green/2/u;k:Fury_Cutter/2',
    'Ghost': 't:Grudge_Lights/3;s:Shadow_Ball/3;h:Dark_Void_Sparkle/1;x:Puff_Purple/2/u;k:Shadow_Claw/1',
    'Steel': 't:Metal_Ball_Ranger/4;s:Weather_Ball/2;h:Metal_Burst_Hit/2;x:Puff_White/2/u;k:Metal_Claw/1',
    'Fire': 't:Lava_Plume_Fire/2;s:Flamethrower_2/2;h:Blast_Burn/2;x:Blast_Seed/3/u;k:Fury_Swipes/3/0-3',
    'Water': 't:Bubbles_Blue/4/1-4;s:Hydro_Cannon/4/0-0;h:Water_Spout_Splash/3;x:Aqua_Tail_Splash/2;k:Slash_Blue_RSE/3',
    'Grass': 't:Leaf_Storm_Leaf_Rotating/2;s:Energy_Ball/2;h:Vine_Whip_2/3;x:Energy_Ball_Hit/3;c:Vine_Whip/2;k:Vine_Whip_2/3',
    'Electric': 't:Charge_Beam_Shot/3;s:Shock_Wave/2;h:Spark/3/0-1;x:Spark/3/u;k:Fangs_Yellow/3',
    'Psychic': 't:Psycho_Cut_Shot/3;s:Psycho_Cut_Ranger/3;h:Circle_Small_Pink_Out/1;x:Puff_Pink/2/u;k:Psycho_Cut_Ranger/4',
    'Ice': 't:Icicle_Spear/4;s:Ice_Ball/4;h:Hail/3;x:Puff_Blue/2/u;k:Slash_Blue_RSE/3',
    'Dragon': 't:Dragon_Pulse_Particle_Purple/4/0-0;s:Dragon_Pulse_Ball/2;h:Circle_Small_Purple_Out/1;x:Puff_Purple/2/u;k:Shadow_Claw/1',
    'Dark': 't:Psycho_Cut_Shot_Dark/3;s:Shadow_Ball/3;h:Dark_Void_Sparkle/1;x:Puff_Black/2/u;k:Bite/3',
    'Fairy': 't:Charm_Heart/4/1-4;s:Healing_Wish_Projectile/3;h:Moonlight_Sparkles/2;x:Puff_Pink/2/u;k:Psycho_Cut_Ranger/4',
}


def tname(o):
    return (o.get('$type', '') if isinstance(o, dict) else '').split(',')[0].split('.')[-1]


def skill_file(dump, name):
    return os.path.join(dump, 'Data', 'Skill', re.sub(r'[^a-z0-9]+', '_', name.lower()).strip('_') + '.json')


def role_of(path, emitter, wrap, src):
    """Which role an effect reference at this JSON path plays, or None to leave it out."""
    p = '.'.join(path)
    if 'OnHitTiles' in p or src == 'BG':
        return None
    if wrap == 'ColumnAnim':
        return 'z'
    if p.startswith('Data.HitFX'):
        return 'h'
    if p.startswith('Explosion'):
        return 'x'
    if p.startswith(('Data.BeforeTryActions', 'Data.IntroFX', 'HitboxAction.PreActions', 'HitboxAction.ActionFX')):
        return 'c'
    if p == 'HitboxAction.Anim':
        return 'b' if src == 'Beam' else 't'
    if p.startswith('HitboxAction.StreamEmitter'):
        return 's'
    if p.startswith('HitboxAction.Emitter'):
        return 'k' if emitter in ('SingleEmitter', 'MoveToEmitter', 'RepeatEmitter') else 'a'
    if p.startswith('HitboxAction.TileEmitter'):
        return 'a'
    return None


def refs(obj, files):
    """Every effect reference in a move file: (role, name, frame time, start, end, dir, under, height, rise)."""
    out = []

    def walk(o, path, emitter, wrap, action, at):
        if isinstance(o, dict):
            t = tname(o)
            if t.endswith('Emitter'):
                emitter, at = t, (int((o.get('LocHeight') or 0) + (o.get('StartHeight') or 0)), int(o.get('HeightSpeed') or 0))
            if t.endswith('Anim') and 'Anim' in o:
                wrap = t
            if t.endswith('Action') and path and path[-1] == 'HitboxAction':
                action = t
            nm = o.get('AnimIndex')
            if nm and nm in files:
                r = role_of(path, emitter, wrap, files[nm][0])
                if r == 'a' and action == 'SelfAction':
                    r = 'c'  # a move used on oneself plays its area on the user
                if r:
                    back = bool(path) and path[-1] == 'AnimBack' or (len(path) > 1 and path[-2] == 'AnimBack')
                    out.append((r, nm, max(1, int(o.get('FrameTime', 1) or 1)), int(o.get('StartFrame', -1)), int(o.get('EndFrame', -1)), int(o.get('AnimDir', -1)), back) + at)
            for k, v in o.items():
                if k != '$type':
                    walk(v, path + [k], emitter, wrap, action, at)
        elif isinstance(o, list):
            for v in o:
                walk(v, path, emitter, wrap, action, at)

    walk(obj, [], '', '', '', (0, 0))
    return out


def read_files(dump):
    """name -> (src, info) for every particle (.dir) and beam (.beam) in the archive."""
    files = {}
    for sub, ext, src in (('Particle', '.dir', 'P'), ('Beam', '.beam', 'Beam')):
        d = os.path.join(dump, 'Content', sub)
        for f in sorted(os.listdir(d)):
            if not f.endswith(ext):
                continue
            b = open(os.path.join(d, f), 'rb').read()
            n = struct.unpack('<q', b[:8])[0]
            t = b[8 + n:]
            w, h = struct.unpack('>II', b[8 + 16:8 + 24])  # the PNG's IHDR
            if src == 'P':
                fw, fh, dt, fc = struct.unpack('<4i', t[:16])
                cols = max(1, w // max(1, fw))
                files[f[:-len(ext)]] = (src, (fw, fh, dt, max(1, min(fc if fc > 0 else cols, cols))))
            else:
                k = struct.unpack('<i', t[:4])[0]
                rc = [struct.unpack('<4i', t[4 + 16 * i:20 + 16 * i]) for i in range(k)]
                fr = struct.unpack('<i', t[4 + 16 * k:8 + 16 * k])[0]
                g = k // 3  # head, body and tail frames, each a row of equal cells
                sz = [rc[0][2:], rc[g][2:], rc[2 * g][2:]]
                ok = k == 3 * g and fr == g and all(rc[q * g + i] == (i * sz[q][0], [0, sz[0][1], sz[0][1] + sz[1][1]][q], sz[q][0], sz[q][1]) for q in range(3) for i in range(g))
                if not ok:
                    print('skipping beam with an unexpected layout:', f, file=sys.stderr)
                    continue
                files[f[:-len(ext)]] = (src, (g,) + sz[0] + sz[1] + sz[2])
    return files


def heights(dump, files):
    """The height and rise most of the archive's moves give each picture."""
    n, d = {}, os.path.join(dump, 'Data', 'Skill')
    for f in sorted(os.listdir(d)):
        if f.endswith('.json'):
            for r in refs(json.load(open(os.path.join(d, f), encoding='utf-8-sig'))['Object'], files):
                c = n.setdefault(r[1], {})
                c[r[7:9]] = c.get(r[7:9], 0) + 1
    return {k: max(c, key=c.get) for k, c in n.items()}


def pick(txt, files):
    """A PICKS entry as {part: [[file, frame time, first, last, dir, under]]}; None for a part taken away."""
    o = {}
    for part in txt.split(';'):
        r, l = part.split(':')
        o[r] = None if l == '-' else []
        for x in l.split(',') if l != '-' else []:
            q = x.split('/')
            if q[0] not in files:
                sys.exit('no such effect: ' + q[0])
            e = [q[0], int(q[1]), -1, -1, -1, False, 0, 0]
            for v in q[2:]:
                if v == 'u':
                    e[5] = True
                elif v[0] in 'dhv':
                    e[{'d': 4, 'h': 6, 'v': 7}[v[0]]] = int(v[1:])
                else:
                    e[2], e[3] = map(int, v.split('-'))
            o[r].append(e)
    return o


def b36(v):
    s, v = '', int(v)
    while True:
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[v % 36] + s
        v //= 36
        if not v:
            return s


def main():
    a = sys.argv[1:]
    if not a or a[0].startswith('-'):
        sys.exit(__doc__)
    dump, check = a[0], '--check' in a
    # the moves, from the game itself
    js = "global.window=global;const f=require('fs'),v=require('vm');v.runInThisContext(f.readFileSync(process.argv[1]+'/js/data.js','utf8')+';globalThis.M=(typeof DATA!==\"undefined\"?DATA.moves:MOVES)');console.log(JSON.stringify(M.map(m=>Array.isArray(m)?m[0]:m.n)))"
    moves = list(dict.fromkeys(json.loads(subprocess.run(['node', '-e', js, ROOT], capture_output=True, text=True, check=True).stdout)))
    files = read_files(dump)
    table, bare = {}, []
    for name in moves:
        f, per = skill_file(dump, name), {}
        if os.path.exists(f):
            for r, nm, ft, s, e, d, back, h, v in refs(json.load(open(f, encoding='utf-8-sig'))['Object'], files):
                lst = per.setdefault(r, [])
                hit = next((x for x in lst if x[0] == nm), None)
                if hit:  # the same picture again (Ember lists each still of its fireball): play it whole
                    if (hit[2], hit[3]) != (s, e):
                        hit[2] = hit[3] = -1
                    continue
                lst.append([nm, ft, s, e, d, back, h, v])
        if name in PICKS:
            for r, l in pick(PICKS[name], files).items():
                if l is None:
                    per.pop(r, None)
                else:
                    per[r] = l
        if per:
            table[name] = per
        else:
            bare.append(name)
    lost = [n for n in PICKS if n not in moves]
    if lost:
        sys.exit('PICKS names moves the game does not have: ' + ', '.join(lost))
    # a pick without a height of its own takes the one most moves give that picture, wherever the archive uses it
    rest = heights(dump, files)
    for name in PICKS:
        for r, l in table[name].items():
            for x in l:
                if r in pick(PICKS[name], files) and not x[6] and not x[7] and x[0] in rest:
                    x[6], x[7] = rest[x[0]]
    used = list(ALWAYS)
    basic = {t: pick(BASIC[t], files) for t in BASIC}
    for per in list(table.values()) + list(basic.values()):
        for lst in per.values():
            for x in lst:
                if x[0] not in used:
                    used.append(x[0])
    used += [n for n in sorted(files) if re.fullmatch(r'Circle_Small_\w+_In|Puff_\w+', n) and n not in used]  # what any beam gathers from, and what any shot bursts into, by colour
    idx = {n: i for i, n in enumerate(used)}

    def enc(x):  # file.frametime[.first.last][.dDIR][.u][.hHEIGHT][.vRISE]
        nm, ft, s, e, d, back, h, v = x
        return b36(idx[nm]) + '.' + b36(ft) + ('.%d.%d' % (max(s, 0), e) if s >= 0 or e >= 0 else '') + ('.d%d' % d if d >= 0 else '') + ('.u' if back else '') + ('.h%d' % h if h else '') + ('.v%d' % v if v else '')

    flist = [n + ':' + ('b' if files[n][0] == 'Beam' else 'p') + ':' + ','.join(str(v) for v in files[n][1]) for n in used]
    rows = [name + '=' + ';'.join(r + ':' + ','.join(enc(x) for x in per[r]) for r in ROLES if r in per) for name, per in table.items()]
    row = lambda per: ';'.join(r + ':' + ','.join(enc(x) for x in per[r]) for r in per)
    block = (BEGIN + '\n// Built by tools/build-mdfx.py: do not edit by hand.\n'
             "const MDX_F = '" + '|'.join(flist) + "';\n"
             "const MDX_M = '" + '|'.join(rows).replace("'", "\\'") + "';\n"
             "const MDX_B = '" + '|'.join(row(per) for per in basic.values()) + "';\n" + END)
    size = sum(os.path.getsize(os.path.join(dump, 'Content', 'Beam' if files[n][0] == 'Beam' else 'Particle', n + ('.beam' if files[n][0] == 'Beam' else '.dir'))) for n in used)
    print('%d moves, %d with effects (%d picked by hand)%s' % (len(moves), len(table), len(PICKS), ', without: ' + ', '.join(bare) if bare else ''))
    print('%d effects, %d KB in the archive; the table is %d bytes' % (len(used), size // 1024, len(block)))
    if check:
        return
    src = open(OUT_JS, encoding='utf-8').read()
    if BEGIN not in src:
        sys.exit('markers not found in js/mdfx.js')
    open(OUT_JS, 'w', encoding='utf-8').write(re.sub(re.escape(BEGIN) + r'.*?' + re.escape(END), lambda _: block, src, flags=re.S))
    print('written into js/mdfx.js')


if __name__ == '__main__':
    main()
