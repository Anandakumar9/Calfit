import * as React from 'react';
import { Eye, Pause, Play, Square, Volume2 } from 'lucide-react';
import type { ExerciseCatalogItem, ExerciseMotionKey } from '../../data/exercises';
import { getPublicDomainDemoFrames } from '../../data/exerciseDemos';
import { useLanguage } from '../../context/LanguageContext';
import { Badge } from '../ui/Card';
import { Button } from '../ui/Button';
import { NativeDialog } from '../ui/Dialog';

const MOTION_CUES: Partial<Record<ExerciseMotionKey, string>> = {
  squat: 'Sit back between heels · knees track toes',
  leg_press: 'Feet hip-width on sled · smooth 2s bend',
  hinge: 'Soft knees · push hips back · flat spine',
  leg_curl: 'Anchor hips · curl heels smoothly back',
  lunge: 'Tall torso · lower back knee straight down',
  calf_raise: 'Full ankle stretch bottom -> pause on toes',
  pushup: 'Straight body line · elbows 45 deg back',
  bench_press: 'Shoulder blades pinched · press over mid-chest',
  incline_press: '35 deg bench · lower gently to upper chest',
  cable_fly: 'Soft elbows · sweep arms in wide hugging arc',
  overhead_press: 'Ribs stacked · press straight overhead',
  lateral_raise: 'Lead with elbows · stop at shoulder height',
  triceps_pushdown: 'Elbows locked by ribs · extend forearms down',
  lat_pulldown: 'Chest tall · drive elbows toward hips',
  pullup: 'Full hang -> pull chest smoothly toward bar',
  seated_row: 'Spine tall · pull handle to lower ribs',
  band_row: 'Anchor steady · squeeze shoulder blades back',
  face_pull: 'Pull rope toward forehead · elbows high',
  db_row: 'Brace 1 hand on bench · pull weight to hip',
  bicep_curl: 'Elbows pinned at sides · curl without swing',
  prone_pull: 'Face down on mat · draw elbows into W shape',
  core_brace: 'Lie flat on back · extend opposite arm & leg',
  plank: 'Forearms stacked · ribs down · straight line',
  walk: 'Tall posture · rhythmic heel-to-toe stride',
  mobility: 'Breathe slow · glide gently through full range',
};

function renderExerciseScene(motionKey: ExerciseMotionKey) {
  const personColor = '#0f766e';
  const limbSecondary = '#0284c7';
  const weightColor = '#d97706';
  const benchColor = '#64748b';
  const floorColor = '#cbd5e1';

  switch (motionKey) {
    case 'core_brace':
      // Dead Bug / Bird-Dog: Lying flat on back on mat, knees bent 90 deg, opposite arm & leg extend cleanly
      return (
        <>
          <rect x="24" y="114" width="172" height="5" rx="2.5" fill={floorColor} />
          {/* Supine torso flat on mat, head at right */}
          <circle cx="170" cy="100" r="8" fill={personColor} />
          <line x1="160" y1="104" x2="96" y2="106" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          {/* Fixed opposite leg bent 90 deg */}
          <polyline points="96,106 94,74 64,74" fill="none" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
          {/* Moving extending leg */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 96 106;-38 96 106;0 96 106"
              dur="2.8s"
              repeatCount="indefinite"
            />
            <polyline points="96,106 94,72 60,72" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* Fixed arm straight up */}
          <line x1="150" y1="102" x2="150" y2="68" stroke={limbSecondary} strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          {/* Moving extending arm overhead */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 150 102;52 150 102;0 150 102"
              dur="2.8s"
              repeatCount="indefinite"
            />
            <line x1="150" y1="102" x2="150" y2="66" stroke={weightColor} strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <text x="110" y="26" textAnchor="middle" fontSize="9" fill="#475569" fontWeight="600">
            BACK FLAT · ALTERNATE ARM &amp; LEG
          </text>
        </>
      );

    case 'db_row':
      // One-Arm Dumbbell Row: Flat bench + hand braced on bench, torso hinged parallel, dumbbell pulled to hip
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          {/* Weight Bench */}
          <rect x="44" y="88" width="96" height="8" rx="3" fill={benchColor} />
          <line x1="56" y1="96" x2="56" y2="126" stroke={benchColor} strokeWidth="4" />
          <line x1="128" y1="96" x2="128" y2="126" stroke={benchColor} strokeWidth="4" />
          {/* Standing leg + knee on bench */}
          <polyline points="116,66 138,94 146,125" fill="none" stroke={limbSecondary} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="114,66 108,88 86,88" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Torso hinged nearly flat + braced support arm */}
          <line x1="115" y1="66" x2="70" y2="56" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <circle cx="58" cy="52" r="8" fill={personColor} />
          <line x1="72" y1="58" x2="66" y2="88" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
          {/* Rowing arm + orange Dumbbell moving vertically */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,18;0,0;0,18"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <polyline points="74,60 92,72 92,92" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="81" y="90" width="22" height="9" rx="3" fill={weightColor} />
          </g>
          <text x="110" y="24" textAnchor="middle" fontSize="9" fill="#475569" fontWeight="600">
            BRACE ON BENCH · PULL TO HIP
          </text>
        </>
      );

    case 'bench_press':
    case 'incline_press': {
      const isIncline = motionKey === 'incline_press';
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          {/* Bench (flat or 35° incline) */}
          {isIncline ? (
            <>
              <line x1="56" y1="98" x2="108" y2="66" stroke={benchColor} strokeWidth="8" strokeLinecap="round" />
              <line x1="56" y1="98" x2="140" y2="98" stroke={benchColor} strokeWidth="7" strokeLinecap="round" />
              <line x1="70" y1="98" x2="70" y2="126" stroke={benchColor} strokeWidth="4" />
              <line x1="130" y1="98" x2="130" y2="126" stroke={benchColor} strokeWidth="4" />
              {/* Athlete leaning on incline */}
              <circle cx="114" cy="56" r="8" fill={personColor} />
              <line x1="108" y1="64" x2="72" y2="90" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
              <polyline points="72,92 140,94 148,125" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <rect x="50" y="92" width="98" height="8" rx="3" fill={benchColor} />
              <line x1="62" y1="100" x2="62" y2="126" stroke={benchColor} strokeWidth="4" />
              <line x1="136" y1="100" x2="136" y2="126" stroke={benchColor} strokeWidth="4" />
              {/* Athlete supine on flat bench */}
              <circle cx="56" cy="80" r="8" fill={personColor} />
              <line x1="66" y1="84" x2="118" y2="86" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
              <polyline points="118,86 146,88 152,125" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}
          {/* Animated pressing arms + barbell/dumbbells */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values={isIncline ? '0,-20;0,2;0,-20' : '0,-22;0,4;0,-22'}
              dur="2.4s"
              repeatCount="indefinite"
            />
            <line
              x1={isIncline ? '94' : '82'}
              y1={isIncline ? '70' : '82'}
              x2={isIncline ? '106' : '82'}
              y2={isIncline ? '44' : '54'}
              stroke={personColor}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <rect
              x={isIncline ? '92' : '64'}
              y={isIncline ? '38' : '48'}
              width={isIncline ? '28' : '36'}
              height="8"
              rx="3"
              fill={weightColor}
            />
          </g>
        </>
      );
    }

    case 'pushup':
      return (
        <>
          <line x1="20" y1="122" x2="200" y2="122" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          {/* Feet anchored at left */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 46 118;12 46 118;0 46 118"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <line x1="46" y1="118" x2="148" y2="74" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="160" cy="68" r="8" fill={personColor} />
            <line x1="146" y1="76" x2="146" y2="120" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
          </g>
        </>
      );

    case 'plank':
      return (
        <>
          <rect x="24" y="116" width="172" height="5" rx="2.5" fill={floorColor} />
          {/* Rigid forearm plank */}
          <line x1="46" y1="114" x2="152" y2="86" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <circle cx="164" cy="82" r="8" fill={personColor} />
          <polyline points="148,88 152,114 170,114" fill="none" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="104" cy="98" r="4.5" fill={weightColor}>
            <animate attributeName="r" values="4;6.5;4" dur="2.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.7;1;0.7" dur="2.2s" repeatCount="indefinite" />
          </circle>
          <text x="110" y="34" textAnchor="middle" fontSize="9" fill="#475569" fontWeight="600">
            HOLD STRAIGHT BODY LINE · BRACE CORE
          </text>
        </>
      );

    case 'prone_pull':
      return (
        <>
          <rect x="24" y="116" width="172" height="5" rx="2.5" fill={floorColor} />
          <line x1="46" y1="112" x2="132" y2="112" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 120 112;-14 120 112;0 120 112"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <line x1="120" y1="112" x2="156" y2="104" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="168" cy="100" r="8" fill={personColor} />
            <polyline points="150,104 134,86 116,94" fill="none" stroke={weightColor} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </>
      );

    case 'hinge':
      // Romanian Deadlift / Hip Hinge: Hips glide back, flat back hinges forward sliding dumbbells down shins
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <polyline points="110,124 106,96 98,74" fill="none" stroke={personColor} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 98 74;48 98 74;0 98 74"
              dur="2.8s"
              repeatCount="indefinite"
            />
            <line x1="98" y1="74" x2="98" y2="38" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="98" cy="26" r="8" fill={personColor} />
            <line x1="100" y1="44" x2="108" y2="76" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
            <rect x="102" y="74" width="14" height="8" rx="2.5" fill={weightColor} />
          </g>
        </>
      );

    case 'leg_press':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          {/* Angled Back Pad */}
          <line x1="46" y1="74" x2="72" y2="110" stroke={benchColor} strokeWidth="7" strokeLinecap="round" />
          <line x1="72" y1="110" x2="104" y2="110" stroke={benchColor} strokeWidth="7" strokeLinecap="round" />
          <circle cx="56" cy="64" r="8" fill={personColor} />
          <line x1="60" y1="74" x2="80" y2="104" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          {/* Animated leg extension + sled footplate */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0;22,-16;0,0"
              dur="2.6s"
              repeatCount="indefinite"
            />
            <polyline points="80,104 114,78 144,64" fill="none" stroke={personColor} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="138" y1="46" x2="154" y2="74" stroke={weightColor} strokeWidth="6" strokeLinecap="round" />
          </g>
        </>
      );

    case 'leg_curl':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <rect x="64" y="66" width="10" height="44" rx="3" fill={benchColor} />
          <rect x="66" y="88" width="44" height="8" rx="3" fill={benchColor} />
          <circle cx="80" cy="48" r="8" fill={personColor} />
          <line x1="80" y1="58" x2="84" y2="86" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <line x1="84" y1="86" x2="122" y2="86" stroke={personColor} strokeWidth="5.5" strokeLinecap="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 122 86;46 122 86;0 122 86"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <line x1="122" y1="86" x2="148" y2="112" stroke={personColor} strokeWidth="5" strokeLinecap="round" />
            <circle cx="148" cy="112" r="5" fill={weightColor} />
          </g>
        </>
      );

    case 'lunge':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0;0,18;0,0"
              dur="2.6s"
              repeatCount="indefinite"
            />
            <circle cx="110" cy="30" r="8" fill={personColor} />
            <line x1="110" y1="40" x2="110" y2="74" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
            <circle cx="96" cy="76" r="5" fill={weightColor} />
            <circle cx="124" cy="76" r="5" fill={weightColor} />
            {/* Front knee bend & rear leg drop */}
            <polyline points="110,74 136,88 136,108" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="110,74 82,92 70,108" fill="none" stroke={limbSecondary} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </>
      );

    case 'calf_raise':
      return (
        <>
          <rect x="74" y="114" width="72" height="12" rx="2" fill={benchColor} />
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0;0,-12;0,0"
              dur="2s"
              repeatCount="indefinite"
            />
            <circle cx="110" cy="32" r="8" fill={personColor} />
            <line x1="110" y1="42" x2="110" y2="84" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
            <line x1="110" y1="84" x2="110" y2="114" stroke={personColor} strokeWidth="5.5" strokeLinecap="round" />
            <rect x="92" y="46" width="36" height="6" rx="2" fill={weightColor} />
          </g>
        </>
      );

    case 'lat_pulldown':
    case 'pullup': {
      const isPullup = motionKey === 'pullup';
      return (
        <>
          <line x1="50" y1="20" x2="170" y2="20" stroke={benchColor} strokeWidth="5" strokeLinecap="round" />
          {!isPullup && <rect x="86" y="102" width="48" height="8" rx="3" fill={benchColor} />}
          {isPullup ? (
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0,16;0,-8;0,16"
                dur="2.6s"
                repeatCount="indefinite"
              />
              <polyline points="82,22 88,52 110,56 132,52 138,22" fill="none" stroke={personColor} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="110" cy="44" r="8" fill={personColor} />
              <line x1="110" y1="54" x2="110" y2="96" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
              <line x1="110" y1="96" x2="104" y2="124" stroke={limbSecondary} strokeWidth="5" strokeLinecap="round" />
            </g>
          ) : (
            <>
              <circle cx="110" cy="56" r="8" fill={personColor} />
              <line x1="110" y1="66" x2="110" y2="102" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
              <polyline points="110,102 140,104 140,126" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0,-24;0,6;0,-24"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
                <line x1="76" y1="48" x2="144" y2="48" stroke={weightColor} strokeWidth="5" strokeLinecap="round" />
                <polyline points="110,68 84,54 84,48" fill="none" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points="110,68 136,54 136,48" fill="none" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </>
          )}
        </>
      );
    }

    case 'seated_row':
    case 'band_row':
    case 'face_pull': {
      const high = motionKey === 'face_pull';
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <line x1="176" y1="26" x2="176" y2="126" stroke={benchColor} strokeWidth="5" strokeLinecap="round" />
          <circle cx="76" cy="50" r="8" fill={personColor} />
          <line x1="76" y1="60" x2="76" y2="96" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <polyline points="76,96 110,108 130,124" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="26,0;-4,0;26,0"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <line x1="80" y1={high ? '52' : '74'} x2="126" y2={high ? '52' : '74'} stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
            <rect x="122" y={high ? '46' : '68'} width="12" height="12" rx="3" fill={weightColor} />
          </g>
          <line x1="134" y1={high ? '52' : '74'} x2="176" y2={high ? '52' : '74'} stroke={floorColor} strokeWidth="2" strokeDasharray="4 3" />
        </>
      );
    }

    case 'overhead_press':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <circle cx="110" cy="48" r="8" fill={personColor} />
          <line x1="110" y1="58" x2="110" y2="92" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <polyline points="96,125 104,92 116,92 124,125" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0;0,-26;0,0"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <polyline points="110,62 84,62 84,48" fill="none" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="110,62 136,62 136,48" fill="none" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="74" y="42" width="18" height="8" rx="3" fill={weightColor} />
            <rect x="128" y="42" width="18" height="8" rx="3" fill={weightColor} />
          </g>
        </>
      );

    case 'lateral_raise':
    case 'cable_fly':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <circle cx="110" cy="38" r="8" fill={personColor} />
          <line x1="110" y1="48" x2="110" y2="88" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <polyline points="98,125 106,88 114,88 122,125" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Left arm */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="68 106 52;0 106 52;68 106 52"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <line x1="106" y1="52" x2="66" y2="52" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="64" cy="52" r="5" fill={weightColor} />
          </g>
          {/* Right arm */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-68 114 52;0 114 52;-68 114 52"
              dur="2.4s"
              repeatCount="indefinite"
            />
            <line x1="114" y1="52" x2="154" y2="52" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="156" cy="52" r="5" fill={weightColor} />
          </g>
        </>
      );

    case 'triceps_pushdown':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <line x1="158" y1="20" x2="158" y2="126" stroke={benchColor} strokeWidth="5" strokeLinecap="round" />
          <circle cx="96" cy="38" r="8" fill={personColor} />
          <line x1="96" y1="48" x2="96" y2="88" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <polyline points="86,125 94,88 102,88 108,125" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Upper arm pinned vertical */}
          <line x1="100" y1="54" x2="108" y2="74" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
          {/* Forearm hinges down smoothly */}
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-26 108 74;40 108 74;-26 108 74"
              dur="2.1s"
              repeatCount="indefinite"
            />
            <line x1="108" y1="74" x2="132" y2="74" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="134" cy="74" r="5" fill={weightColor} />
          </g>
        </>
      );

    case 'bicep_curl':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <circle cx="104" cy="36" r="8" fill={personColor} />
          <line x1="104" y1="46" x2="104" y2="86" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
          <polyline points="96,125 102,86 108,86 114,125" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="104" y1="52" x2="106" y2="74" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="55 106 74;-55 106 74;55 106 74"
              dur="2.2s"
              repeatCount="indefinite"
            />
            <line x1="106" y1="74" x2="130" y2="74" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="132" cy="74" r="5.5" fill={weightColor} />
          </g>
        </>
      );

    case 'walk':
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="-10,0;10,0;-10,0"
              dur="2s"
              repeatCount="indefinite"
            />
            <circle cx="110" cy="34" r="8" fill={personColor} />
            <line x1="110" y1="44" x2="110" y2="82" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
            <polyline points="110,82 126,102 132,124" fill="none" stroke={personColor} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="110,82 94,104 86,124" fill="none" stroke={limbSecondary} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="110" y1="52" x2="130" y2="70" stroke={weightColor} strokeWidth="4" strokeLinecap="round" />
            <line x1="110" y1="52" x2="90" y2="70" stroke={limbSecondary} strokeWidth="4" strokeLinecap="round" />
          </g>
        </>
      );

    case 'mobility':
      // Cat-Cow spinal flexion & extension on all fours
      return (
        <>
          <rect x="24" y="118" width="172" height="5" rx="2.5" fill={floorColor} />
          <circle cx="152" cy="76" r="8" fill={personColor} />
          <line x1="138" y1="80" x2="138" y2="118" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
          <polyline points="72,82 72,116 54,116" fill="none" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M72,82 Q105,64 138,80" fill="none" stroke={personColor} strokeWidth="6" strokeLinecap="round">
            <animate
              attributeName="d"
              values="M72,82 Q105,60 138,80;M72,82 Q105,98 138,80;M72,82 Q105,60 138,80"
              dur="3.2s"
              repeatCount="indefinite"
            />
          </path>
        </>
      );

    case 'squat':
    default:
      return (
        <>
          <line x1="20" y1="126" x2="200" y2="126" stroke={floorColor} strokeWidth="3" strokeLinecap="round" />
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0;0,24;0,0"
              dur="2.6s"
              repeatCount="indefinite"
            />
            <circle cx="102" cy="30" r="8" fill={personColor} />
            <line x1="102" y1="40" x2="98" y2="78" stroke={personColor} strokeWidth="6" strokeLinecap="round" />
            {/* Counterbalance arm reaching forward */}
            <line x1="100" y1="46" x2="134" y2="48" stroke={limbSecondary} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="102" cy="46" r="4.5" fill={weightColor} />
            {/* Bent knees + planted feet */}
            <polyline points="98,78 122,94 114,102" fill="none" stroke={personColor} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* Fixed planted lower leg anchor */}
          <line x1="114" y1="102" x2="112" y2="125" stroke={personColor} strokeWidth="5.5" strokeLinecap="round" />
        </>
      );
  }
}

export function ExerciseMotionGraphic({
  exerciseId,
  motionKey,
  label,
}: {
  exerciseId?: string;
  motionKey: ExerciseMotionKey;
  label: string;
}) {
  const cue = MOTION_CUES[motionKey] ?? '2s controlled lower · smooth drive';
  const frames = React.useMemo(
    () => getPublicDomainDemoFrames(exerciseId, motionKey),
    [exerciseId, motionKey]
  );
  const [frameIdx, setFrameIdx] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
    setFrameIdx(0);
  }, [exerciseId, motionKey]);

  React.useEffect(() => {
    if (!frames || imgFailed || paused) return;
    const timer = window.setInterval(() => {
      setFrameIdx((i) => (i === 0 ? 1 : 0));
    }, 900);
    return () => window.clearInterval(timer);
  }, [frames, imgFailed, paused]);

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 space-y-2.5">
      {frames && !imgFailed ? (
        <div className="relative w-full overflow-hidden rounded-xl bg-white">
          <img
            src={frames[frameIdx]}
            alt={`${label} — ${frameIdx === 0 ? 'Start posture' : 'Peak movement'}`}
            loading="eager"
            onError={() => setImgFailed(true)}
            className="mx-auto h-48 sm:h-56 w-full object-contain transition-opacity duration-200"
          />
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
            <span className="rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              {frameIdx === 0 ? 'Step 1 · Start' : 'Step 2 · Peak'}
            </span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play movement demo' : 'Pause movement demo'}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-black/70 px-2.5 text-[11px] font-medium text-white cursor-pointer"
            >
              {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              <span>{paused ? 'Play' : 'Pause'}</span>
            </button>
          </div>
        </div>
      ) : (
        <svg
          viewBox="0 0 220 144"
          className="h-36 w-full max-w-[260px]"
          role="img"
          aria-label={`Animated posture demonstration for ${label}`}
        >
          {renderExerciseScene(motionKey)}
        </svg>
      )}
      <span className="rounded-full bg-[var(--amber-soft)] px-3 py-1 text-xs font-medium text-[var(--amber)] text-center">
        {cue}
      </span>
    </div>
  );
}

export function ExerciseDemoButton({ exercise }: { exercise: ExerciseCatalogItem }) {
  const [open, setOpen] = React.useState(false);
  const [speaking, setSpeaking] = React.useState(false);
  const { language, languageOption } = useLanguage();
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = React.useRef<string | null>(null);

  const stopVoiceNote = React.useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // Ignore
      }
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setSpeaking(false);
  }, []);

  React.useEffect(() => {
    if (!open) stopVoiceNote();
    return () => stopVoiceNote();
  }, [open, stopVoiceNote]);

  async function toggleVoiceNote() {
    if (speaking) {
      stopVoiceNote();
      return;
    }

    const script = `${exercise.name}. Targets ${exercise.primaryMuscles.join(', ')}. ${exercise.instructions} Avoid this mistake: ${exercise.commonErrors}`;
    setSpeaking(true);

    if (
      language === 'en' &&
      typeof Audio !== 'undefined' &&
      typeof URL.createObjectURL === 'function' &&
      navigator.onLine !== false
    ) {
      try {
        const res = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: script.slice(0, 560) }),
        });
        if (res.ok && res.status === 200) {
          const blob = await res.blob();
          if (blob.size > 200) {
            const url = URL.createObjectURL(blob);
            audioUrlRef.current = url;
            const audio = new Audio(url);
            audioRef.current = audio;
            audio.onended = () => setSpeaking(false);
            audio.onerror = () => setSpeaking(false);
            await audio.play();
            return;
          }
        }
      } catch {
        // Fallback to Web Speech
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(script);
        utter.lang = languageOption.speechLocale;
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Ignore
      }
    }
    setSpeaking(false);
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={() => setOpen(true)}
      >
        <Eye className="h-4 w-4 text-[var(--primary)] shrink-0" aria-hidden="true" />
        <span>Watch form</span>
      </Button>

      {open && (
        <NativeDialog
          open={open}
          onClose={() => setOpen(false)}
          title={`${exercise.name} — Form Demo`}
        >
          <div className="space-y-4">
            <ExerciseMotionGraphic
              exerciseId={exercise.id}
              motionKey={exercise.motionKey}
              label={exercise.name}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="primary">{exercise.primaryMuscles.join(', ')}</Badge>
                <Badge tone="neutral">{exercise.difficulty}</Badge>
              </div>

              <Button
                type="button"
                size="sm"
                variant={speaking ? 'secondary' : 'primary'}
                onClick={() => void toggleVoiceNote()}
              >
                {speaking ? (
                  <>
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stop voice cue</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Listen to form guide</span>
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-1">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                How to perform cleanly
              </h4>
              <p className="text-sm text-[var(--text)] leading-relaxed">{exercise.instructions}</p>
            </div>

            <div className="rounded-xl bg-[var(--amber-soft)] p-3 text-xs text-[var(--amber)]">
              <strong>Common mistake to avoid:</strong> {exercise.commonErrors}
            </div>
          </div>
        </NativeDialog>
      )}
    </>
  );
}
