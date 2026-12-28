/* =====================================================================
   1. MACHINE — B52 EVO specs
   "src" says where each figure comes from; assumed values are flagged.
   ===================================================================== */
const MACHINE = {
  smithBar: 39.55,      // lb, manufacturer: "weight of the Smith machine (ignoring friction)" — not counterbalanced
  smithBarRound: 40,
  stackMax: 170,        // lb per side (17 plates × 10 lb)
  stackStep: 10,        // lb per pin hole (assumed from 17 plates totalling 170 lb)
  cableRatio: 2,        // 2:1 → handle feels about half the pin weight
  olyBar: 45,           // your own Olympic bar for rack / landmine work (assumed; not included)
  ezBar: 15,            // typical EZ curl bar weight (lb); bars vary about 10–20 lb (assumed)
  plateStep: 2.5        // smallest plate per side assumed (lb)
};
const SPECS = [
  ["Smith bar weight","39.55 lb (ignoring friction). No counterbalance is listed, so count the full bar.","confirmed","Major Fitness Help Center: Product information of B52evo"],
  ["Smith hook positions","11 positions, 3.94 in apart, from 25.55 in to 77.95 in off the floor","confirmed","Major Fitness Help Center"],
  ["Smith bar capacity","400 lb per Major Fitness (some retailers list 500 lb). This app uses 400 lb.","confirmed (conflicting)","Major Fitness Help Center; FitnessZone / Home Fitness Supplies list 500 lb"],
  ["Cable ratio","2:1. With 100 lb pinned you pull about 50 lb (ignoring friction). It can't be converted to 1:1.","confirmed","Major Fitness Help Center"],
  ["Weight stacks","Dual 170 lb stacks, 17 plates per side, so each pin hole adds about 10 lb (about 5 lb at the handle)","confirmed (plate size inferred)","Major Fitness Help Center; Major Fitness weight-stack page (17 plates = 170 lb)"],
  ["Cable system capacity","400 lb per side","confirmed","Major Fitness Help Center"],
  ["Cable adjustment","31–32 holes, 1.97 in apart","confirmed","Major Fitness Help Center / retailer spec sheets"],
  ["Multi-Angle Flex Arms","5 horizontal + 4 vertical positions (Freedom Connector)","confirmed","Major Fitness Help Center; B52 series comparison page"],
  ["Pull-up bar","Multi-grip; 600 lb capacity","confirmed","Major Fitness Help Center"],
  ["J-hooks / safety arms","Sandwich J-hooks 1,500 lb; safety spotter arms 1,500 lb static","confirmed","Major Fitness Help Center"],
  ["Uprights","31 holes, 1.02 in diameter, 1.97 in apart, from 10.83 in to 69.88 in","confirmed","Major Fitness Help Center"],
  ["Dip bars","Included, 1,100 lb capacity","confirmed","Major Fitness Help Center"],
  ["Landmine","360° landmine included (uses your own Olympic bar)","confirmed","Major Fitness Help Center"],
  ["Included attachments","Flex arms, sandwich J-hooks, safety spotter arms, plate holder, 360° landmine, adjustable foot plate, lat pulldown bar, straight bar, 2 nylon stirrup handles, T-bar, band pegs, dip bars","confirmed","Major Fitness Help Center"],
  ["Rope / ankle strap / Olympic bar / plates / bench","Not listed as included. The app assumes you have plates and a bench, and offers alternatives where a rope or ankle strap would normally be used.","assumed","Not in the included-accessories list"],
  ["Dumbbells / EZ curl bar","Not part of the B52 EVO. The app assumes you have a pair of dumbbells and an EZ curl bar (counted as about 15 lb) and uses them for muscle-building accessories.","assumed","Added at your request"],
  ["Size","78.7 × 67.7 × 82.6 in (W×D×H); interior 43.0 × 55.2 in","confirmed","Major Fitness Help Center"]
];

/* =====================================================================
   3. STYLES — workout style definitions ("inspired by", not affiliated)
   Day templates list movement-pattern slots; the engine fills them from the library.
   Slot: [pattern, role] role: "main" | "sec" | "acc" | "core" | "plyo" ; optional prefer station(s)
   ===================================================================== */
const STYLE_ORDER = ["p90x","girvan","bodybuilding","ulf","hiit","strength","functional"];
const STYLES = {
  p90x:{line:"Fast circuits that keep changing — strength, cardio and yoga.",name:"Circuit Confusion",inspired:"P90X-inspired",
    blurb:"High-intensity circuits that rotate exercise variations every week (muscle confusion). Mixes strength, plyo/cardio and yoga/mobility days.",
    rotate:1, fmt:"circuit"},
  girvan:{line:"High-volume, slow-tempo lifting that adds a little more every week.",name:"Progressive Volume",inspired:"Caroline Girvan-inspired",
    blurb:"Progressive overload, high volume and slow tempo (3-1-1: lower for 3 seconds, pause 1, lift in 1). Supersets and drop sets, with dumbbell-style moves adapted to the cables and Smith.",
    rotate:0, fmt:"superset"},
  bodybuilding:{line:"Classic muscle-building splits, one body part at a time.",name:"Bodybuilding Split",inspired:"Classic bodybuilding",
    blurb:"Hypertrophy split chosen by days per week: full body, push/pull/legs, upper/lower, or a bro split.",
    rotate:0, fmt:"straight"},
  hiit:{line:"Short, sweaty work/rest intervals to burn fat and build stamina.",name:"HIIT / Metabolic",inspired:"Metabolic conditioning",
    blurb:"Timed work/rest stations using light Smith, cable and landmine work plus bodyweight plyos. Short and sweaty.",
    rotate:1, fmt:"timed"},
  strength:{line:"Heavy Smith squat, bench and rows — low reps, big lifts.",name:"Strength Focus",inspired:"Powerbuilding / RPE-based",
    blurb:"Heavy Smith squat, bench, rows, press and RDL at lower reps with RPE targets, plus a few accessories.",
    rotate:0, fmt:"straight"},
  ulf:{line:"Upper, Lower and Full Body — 3 days a week, about 45 minutes, every muscle twice a week.",name:"Upper / Lower / Full",inspired:"3-day hypertrophy split",
    blurb:"Three 45-minute muscle-building days: Day 1 Upper Body, Day 2 Lower Body, Day 3 Full Body. Every major muscle is trained twice a week (upper muscles on Upper + Full Body, lower muscles on Lower + Full Body), with B52 EVO compounds plus dumbbell and EZ curl bar work, and supersets to fit the volume into 45 minutes. Always 3 days a week.",
    rotate:0, fmt:"superset", fixedDays:3},
  functional:{line:"Athletic moves: landmine rotations, chops, single-leg and carries.",name:"Functional / Athletic",inspired:"Athletic performance",
    blurb:"Landmine rotations, cable chops, single-leg work, carries and power moves, in pairs and circuits.",
    rotate:2, fmt:"superset"}
};
// Day template bank
const D = (name,focus,type,slots,extra)=>Object.assign({name,focus,type,slots},extra||{});
const DAYS = {
  // P90X-inspired
  px_cb:D("Chest & Back","Push/pull circuit + abs","circuit",[["hpush","main","smith_bench"],["vpull","main","lat_pulldown"],["hpush","sec","db_incline_press"],["hpull","sec","db_chest_supported_row"],["fly","acc","fly_mid"],["vpull","acc"],["hpush","acc"],["hpull","acc"],["core","core"],["rotation","core"]]),
  px_plyo:D("Plyo & Cardio","Jump & conditioning intervals","hiit",[["plyo","plyo"],["fullbody","plyo"],["plyo","plyo"],["lunge","plyo"],["plyo","plyo"],["fullbody","plyo"],["plyo","plyo"],["core","plyo"]]),
  px_sa:D("Shoulders & Arms","Tri-set circuit","circuit",[["vpush","main","db_shoulder_press"],["biceps","sec","ez_curl"],["triceps","sec","ez_skullcrusher"],["delts","acc","db_lateral_raise"],["biceps","acc","db_incline_curl"],["triceps","acc","ez_oh_extension"],["delts","acc","db_rear_delt_fly"],["biceps","acc","db_hammer_curl"],["triceps","acc"]]),
  px_yoga:D("Yoga & Mobility","Flexibility, balance, breath","flex",[]),
  px_lb:D("Legs & Back","Lower body + pulls","circuit",[["squat","main","smith_squat"],["vpull","main"],["lunge","sec","db_bulgarian"],["hpull","sec","db_one_arm_row"],["hinge","acc","db_rdl"],["vpull","acc"],["calves","acc","smith_calf"],["glute","acc","smith_hip_thrust"],["core","core"]]),
  px_core:D("Core & Kick Cardio","Core + cardio intervals","hiit",[["rotation","core"],["plyo","plyo"],["core","core"],["plyo","plyo"],["carry","core"],["plyo","plyo"],["rotation","core"],["core","core"]]),
  px_total:D("Total Body Circuit","Full-body strength circuit","circuit",[["squat","main","smith_squat"],["hpush","main","db_incline_press"],["hpull","sec","db_chest_supported_row"],["hinge","sec","db_rdl"],["vpush","acc","db_shoulder_press"],["lunge","acc","db_reverse_lunge"],["core","core"],["rotation","core"]]),
  // Girvan-inspired
  gv_lq:D("Lower — Quads","Squat focus, tempo","strength",[["squat","main","smith_squat"],["lunge","sec","db_bulgarian","B"],["hinge","sec","smith_rdl","B"],["calves","acc","smith_calf","C"],["glute","acc","smith_hip_thrust","C"]]),
  gv_push:D("Upper — Push","Chest, shoulders, triceps","strength",[["hpush","main","smith_incline"],["hpush","sec","db_flat_press","B"],["fly","acc","fly_mid","B"],["delts","acc","db_lateral_raise","C"],["triceps","acc","ez_oh_extension","C"]]),
  gv_lg:D("Lower — Glutes & Hams","Hinge focus, tempo","strength",[["hinge","main","smith_rdl"],["glute","sec","smith_hip_thrust","B"],["lunge","sec","db_reverse_lunge","B"],["squat","acc","smith_front_squat","C"],["calves","acc","db_calf_raise","C"]]),
  gv_pull:D("Upper — Pull","Back, rear delts, biceps","strength",[["vpull","main","lat_pulldown"],["hpull","sec","db_chest_supported_row","B"],["delts","acc","db_rear_delt_fly","B"],["biceps","acc","db_incline_curl","C"],["biceps","acc","ez_curl","C"]]),
  gv_upper:D("Upper Body","Push + pull supersets","strength",[["hpush","main","smith_incline","M"],["vpull","main","lat_pulldown","M"],["hpull","sec","db_chest_supported_row","B"],["delts","sec","db_lateral_raise","B"],["biceps","acc","ez_curl","C"],["triceps","acc","ez_skullcrusher","C"]]),
  gv_full:D("Full Body","Total-body volume","strength",[["squat","main","smith_squat"],["hpush","sec","db_incline_press","B"],["hpull","sec","cable_seated_row","B"],["hinge","sec","db_rdl","C"],["delts","acc","db_lateral_raise","C"],["delts","acc","db_rear_delt_fly","D"],["calves","acc","db_calf_raise","D"]]),
  gv_arms:D("Shoulders & Arms","Pump day, drop sets","strength",[["vpush","main","db_shoulder_press"],["delts","sec","db_lateral_raise","B"],["delts","sec","cable_face_pull","B"],["biceps","acc","ez_curl","C"],["triceps","acc","ez_oh_extension","C"],["biceps","acc","db_hammer_curl","D"],["triceps","acc","cable_pushdown","D"]]),
  // Bodybuilding
  bb_push:D("Push","Chest, shoulders, triceps","strength",[["hpush","main","smith_bench"],["hpush","sec","db_incline_press","B"],["delts","acc","db_lateral_raise","B"],["fly","acc","fly_low_high","C"],["triceps","acc","ez_skullcrusher","C"],["triceps","acc","cable_oh_triceps"]]),
  bb_pull:D("Pull","Back, rear delts, biceps","strength",[["vpull","main","lat_pulldown"],["hpull","main","db_chest_supported_row"],["delts","acc","cable_face_pull","B"],["biceps","acc","ez_curl","B"],["biceps","acc","db_incline_curl","C"],["traps","acc","db_shrug","C"]]),
  bb_legs:D("Legs","Quads, hams, glutes, calves","strength",[["squat","main","smith_squat"],["hinge","sec","db_rdl","B"],["lunge","sec","db_bulgarian","B"],["glute","acc","smith_hip_thrust","C"],["calves","acc","smith_calf","C"]]),
  bb_upper:D("Upper","Push + pull","strength",[["hpush","main","smith_incline","M"],["hpull","main","db_chest_supported_row","M"],["vpull","sec","lat_pulldown","B"],["delts","sec","db_lateral_raise","B"],["biceps","acc","ez_curl","C"],["triceps","acc","ez_oh_extension","C"]]),
  bb_lower:D("Lower","Squat + hinge","strength",[["squat","main","smith_squat"],["hinge","main","db_rdl"],["lunge","sec","db_bulgarian","B"],["calves","acc","smith_calf","B"],["glute","acc","smith_hip_thrust"]]),
  bb_fbA:D("Full Body A","Squat, press, row","strength",[["squat","main","smith_squat"],["hpush","main","smith_incline"],["hpull","sec","db_chest_supported_row","B"],["hinge","sec","db_rdl","B"],["delts","acc","db_lateral_raise","C"],["biceps","acc","ez_curl","C"]]),
  bb_fbB:D("Full Body B","Hinge, pull, press","strength",[["hinge","main","smith_rdl"],["hpush","main","db_flat_press"],["vpull","sec","lat_pulldown","B"],["lunge","sec","db_bulgarian","B"],["delts","acc","db_rear_delt_fly"],["triceps","acc","ez_oh_extension","C"],["calves","acc","db_calf_raise","C"]]),
  bb_chest:D("Chest","Bro split — chest","strength",[["hpush","main","smith_bench"],["hpush","sec","db_incline_press","B"],["fly","acc","fly_mid","B"],["triceps","acc","ez_skullcrusher","C"],["delts","acc","db_lateral_raise","C"]]),
  bb_back:D("Back","Bro split — back","strength",[["vpull","main","lat_pulldown"],["hpull","main","db_chest_supported_row"],["hpull","sec","db_one_arm_row","B"],["delts","acc","db_rear_delt_fly","B"],["biceps","acc","ez_curl"]]),
  bb_shoulders:D("Shoulders","Bro split — delts","strength",[["vpush","main","db_shoulder_press"],["delts","sec","db_lateral_raise","B"],["delts","acc","cable_face_pull","B"],["delts","acc","cable_lateral","C"],["traps","acc","db_shrug","C"]]),
  bb_arms:D("Arms","Bro split — biceps & triceps","strength",[["biceps","main","ez_curl","M"],["triceps","main","ez_skullcrusher","M"],["biceps","acc","db_incline_curl","B"],["triceps","acc","ez_oh_extension","B"],["biceps","acc","db_hammer_curl","C"],["triceps","acc","cable_pushdown","C"]]),
  // Upper / Lower / Full (3 days, ~45 min)
  ulf_upper:D("Upper Body","Chest, back, shoulders, arms","strength",[
    ["hpush","main","smith_incline","M"],["hpull","main","db_chest_supported_row","M"],
    ["vpull","sec","lat_pulldown","A"],["delts","sec","db_lateral_raise","A"],
    ["biceps","acc","ez_curl","B"],["triceps","acc","ez_skullcrusher","B"],
    ["delts","acc","db_rear_delt_fly"]]),
  ulf_lower:D("Lower Body","Quads, hamstrings, glutes, calves","strength",[
    ["squat","main","smith_squat","M"],["hinge","main","db_rdl","M"],
    ["lunge","sec","db_bulgarian","A"],["calves","sec","smith_calf","A"],
    ["glute","acc","smith_hip_thrust"]]),
  ulf_full:D("Full Body","Whole body: squat, hinge, press, pull, arms","strength",[
    ["hpush","main","db_incline_press","M"],["hinge","main","smith_rdl","M"],
    ["squat","sec","smith_front_squat","A"],["hpull","sec","cable_seated_row","A"],
    ["delts","acc","db_rear_delt_fly","B"],["delts","acc","db_lateral_raise","B"],
    ["biceps","acc","db_hammer_curl","C"],["triceps","acc","ez_oh_extension","C"],
    ["calves","acc","db_calf_raise"]]),
  // HIIT
  hi_a:D("Metabolic Full Body A","Timed stations","hiit",[["squat","plyo","smith_squat"],["hpush","plyo","db_flat_press"],["plyo","plyo"],["hpull","plyo","db_chest_supported_row"],["hinge","plyo","db_rdl"],["core","plyo"],["plyo","plyo"],["rotation","plyo"]]),
  hi_lower:D("Lower Burn","Legs + cardio","hiit",[["squat","plyo","db_goblet_squat"],["plyo","plyo"],["lunge","plyo","db_reverse_lunge"],["glute","plyo","smith_hip_thrust"],["plyo","plyo"],["hinge","plyo","db_rdl"],["calves","plyo","db_calf_raise"],["core","plyo"]]),
  hi_upper:D("Upper + Core Burn","Push/pull + core","hiit",[["hpush","plyo","db_incline_press"],["hpull","plyo","db_one_arm_row"],["plyo","plyo"],["vpush","plyo","db_shoulder_press"],["vpull","plyo","lat_pulldown"],["delts","plyo","db_lateral_raise"],["biceps","plyo","ez_curl"],["triceps","plyo","ez_skullcrusher"]]),
  hi_b:D("Metabolic Full Body B","Landmine + cable complex","hiit",[["fullbody","plyo","landmine"],["rotation","plyo"],["hinge","plyo","db_rdl"],["lunge","plyo","db_bulgarian"],["hpull","plyo","db_chest_supported_row"],["delts","plyo","db_rear_delt_fly"],["hpush","plyo","db_flat_press"],["core","plyo"]]),
  // Strength
  st_sq:D("Squat Day","Heavy Smith squat + upper accessories","strength",[["squat","main","smith_squat"],["hpush","sec","smith_bench"],["hpull","sec","db_chest_supported_row"],["lunge","acc","db_bulgarian","A"],["calves","acc","smith_calf","A"]]),
  st_bench:D("Bench Day","Heavy Smith bench + back & arms","strength",[["hpush","main","smith_bench"],["hpull","main","smith_row"],["delts","acc","db_lateral_raise","A"],["triceps","acc","ez_skullcrusher","A"],["biceps","acc","ez_curl"]]),
  st_hinge:D("Hinge Day","Heavy RDL + pull & glutes","strength",[["hinge","main","smith_rdl"],["vpull","sec","lat_pulldown"],["glute","sec","smith_hip_thrust"],["delts","acc","db_rear_delt_fly","A"],["calves","acc","db_calf_raise","A"]]),
  st_press:D("Press Day","Overhead strength + arms","strength",[["vpush","main","smith_ohp"],["vpull","main","lat_pulldown"],["hpush","sec","db_incline_press"],["delts","acc","db_lateral_raise","A"],["biceps","acc","db_incline_curl","A"]]),
  st_upper:D("Upper Strength","Bench + row + arms","strength",[["hpush","main","smith_bench"],["hpull","main","db_chest_supported_row"],["vpush","sec","db_shoulder_press","A"],["vpull","sec","lat_pulldown","A"],["triceps","acc","ez_oh_extension","B"],["biceps","acc","ez_curl","B"]]),
  st_lower:D("Lower Strength","Squat + RDL","strength",[["squat","main","smith_squat"],["hinge","main","db_rdl"],["lunge","sec","db_bulgarian","A"],["calves","acc","smith_calf","A"],["glute","acc","smith_hip_thrust"]]),
  st_acc:D("Accessory / Weak Points","Arms, delts, calves, core","strength",[["delts","acc","db_lateral_raise","A"],["delts","acc","db_rear_delt_fly","A"],["biceps","acc","ez_curl","B"],["triceps","acc","ez_skullcrusher","B"],["calves","acc","db_calf_raise"]]),
  // Functional
  fn_power:D("Power & Rotation","Landmine + chops","circuit",[["fullbody","main","landmine"],["rotation","sec"],["hinge","sec","db_rdl"],["rotation","sec","landmine"],["squat","acc","db_goblet_squat"],["delts","acc","db_rear_delt_fly"],["core","core"]]),
  fn_single:D("Single-Leg & Carry","Balance and stability","strength",[["lunge","main","db_bulgarian"],["hinge","sec","db_rdl","B"],["carry","sec","cable_suitcase_march","B"],["lunge","acc","db_reverse_lunge","C"],["hpull","acc","db_one_arm_row","C"],["calves","acc","db_calf_raise"],["rotation","core"]]),
  fn_pushpull:D("Athletic Push-Pull","Unilateral upper","strength",[["vpush","main","landmine"],["hpull","main","db_one_arm_row"],["hpush","sec","db_incline_press","B"],["vpull","sec","lat_pulldown","B"],["delts","acc","db_rear_delt_fly","C"],["biceps","acc","db_hammer_curl","C"],["triceps","acc","ez_oh_extension"],["rotation","core"]]),
  fn_circuit:D("Athletic Circuit","Full-body circuit","circuit",[["fullbody","main"],["lunge","sec","db_reverse_lunge"],["hpull","sec","db_chest_supported_row"],["hinge","acc","db_rdl"],["hpush","acc","db_flat_press"],["plyo","plyo"],["rotation","core"],["carry","core"]]),
};
/** Which day templates to use for a style + days/week (+ customization). */
function styleDays(style,n,cust){
  const cardio=cust.cardio!==false, flex=cust.flex!==false;
  let k;
  switch(style){
    case "ulf":
      k=["ulf_upper","ulf_lower","ulf_full"]; break;
    case "p90x":
      k={2:["px_cb","px_lb"],3:["px_cb","px_lb","px_sa"],4:["px_cb","px_plyo","px_sa","px_lb"],5:["px_cb","px_plyo","px_sa","px_yoga","px_lb"],6:["px_cb","px_plyo","px_sa","px_yoga","px_lb","px_core"]}[n];
      if(!cardio) k=k.map(x=>x==="px_plyo"?"px_total":x==="px_core"?"px_total":x);
      if(!flex) k=k.map(x=>x==="px_yoga"?"px_total":x);
      break;
    case "girvan":
      k={2:["gv_full","gv_full"],3:["gv_upper","gv_lq","gv_full"],4:["gv_lq","gv_push","gv_lg","gv_pull"],5:["gv_lq","gv_push","gv_lg","gv_pull","gv_arms"],6:["gv_lq","gv_push","gv_lg","gv_pull","gv_arms","gv_full"]}[n]; break;
    case "bodybuilding":{
      const sp=cust.split||"auto";
      if(sp==="bro") k={2:["bb_fbA","bb_fbB"],3:["bb_chest","bb_back","bb_legs"],4:["bb_chest","bb_back","bb_legs","bb_arms"],5:["bb_chest","bb_back","bb_legs","bb_shoulders","bb_arms"],6:["bb_chest","bb_back","bb_legs","bb_shoulders","bb_arms","bb_fbA"]}[n];
      else if(sp==="ppl") k={2:["bb_upper","bb_lower"],3:["bb_push","bb_pull","bb_legs"],4:["bb_push","bb_pull","bb_legs","bb_upper"],5:["bb_push","bb_pull","bb_legs","bb_upper","bb_lower"],6:["bb_push","bb_pull","bb_legs","bb_push","bb_pull","bb_legs"]}[n];
      else if(sp==="ul") k={2:["bb_upper","bb_lower"],3:["bb_upper","bb_lower","bb_fbA"],4:["bb_upper","bb_lower","bb_upper","bb_lower"],5:["bb_upper","bb_lower","bb_upper","bb_lower","bb_arms"],6:["bb_upper","bb_lower","bb_upper","bb_lower","bb_upper","bb_lower"]}[n];
      else if(sp==="fb") k={2:["bb_fbA","bb_fbB"],3:["bb_fbA","bb_fbB","bb_fbA"],4:["bb_fbA","bb_fbB","bb_fbA","bb_fbB"],5:["bb_fbA","bb_fbB","bb_fbA","bb_fbB","bb_arms"],6:["bb_fbA","bb_fbB","bb_fbA","bb_fbB","bb_fbA","bb_fbB"]}[n];
      else k={2:["bb_fbA","bb_fbB"],3:["bb_upper","bb_lower","bb_fbB"],4:["bb_upper","bb_lower","bb_upper","bb_lower"],5:["bb_push","bb_pull","bb_legs","bb_upper","bb_lower"],6:["bb_push","bb_pull","bb_legs","bb_push","bb_pull","bb_legs"]}[n];
      break;}
    case "hiit":
      k={2:["hi_a","hi_b"],3:["hi_a","hi_lower","hi_upper"],4:["hi_a","hi_lower","hi_upper","hi_b"],5:["hi_a","hi_lower","hi_upper","hi_b","px_yoga"],6:["hi_a","hi_lower","hi_upper","hi_b","px_core","px_yoga"]}[n];
      if(!flex) k=k.map(x=>x==="px_yoga"?"hi_a":x);
      break;
    case "strength":
      k={2:["st_lower","st_upper"],3:["st_sq","st_bench","st_hinge"],4:["st_upper","st_lower","st_press","st_hinge"],5:["st_sq","st_bench","st_hinge","st_press","st_acc"],6:["st_sq","st_bench","st_hinge","st_press","st_upper","st_acc"]}[n]; break;
    case "functional":
      k={2:["fn_power","fn_pushpull"],3:["fn_power","fn_single","fn_pushpull"],4:["fn_power","fn_single","fn_pushpull","fn_circuit"],5:["fn_power","fn_single","fn_pushpull","fn_circuit","px_yoga"],6:["fn_power","fn_single","fn_pushpull","fn_circuit","px_plyo","px_yoga"]}[n];
      if(!flex) k=k.map(x=>x==="px_yoga"?"fn_circuit":x);
      if(!cardio) k=k.map(x=>x==="px_plyo"?"fn_single":x);
      break;
  }
  return k.map(id=>Object.assign({},DAYS[id],{tpl:id}));
}
// Yoga / mobility sequence for flex days and cooldowns (hold seconds)
const FLEX = [
  ["Cat–cow","60 s, slow, with breath"],["Downward dog","45 s, pedal the heels"],["Low lunge (each side)","45 s, hips forward"],
  ["Runner's lunge with twist (each side)","30 s"],["Warrior II (each side)","30 s, then reverse warrior"],["Triangle (each side)","30 s"],
  ["Chair pose","30 s × 2"],["Tree pose (each side)","30 s, use the Smith upright for balance"],["Pigeon (each side)","60 s"],
  ["Hanging lat stretch (pull-up bar)","2 × 20 s, feet supported"],["Doorway chest stretch on an upright (each side)","30 s"],
  ["Thread the needle (each side)","30 s"],["Seated forward fold","60 s"],["Supine twist (each side)","45 s"],["Child's pose","60 s"],
  ["Box breathing","2 min: 4 s in, 4 s hold, 4 s out, 4 s hold"]
];
// Warm-up building blocks by day emphasis
const WARM = {
  general:["2 min easy cardio: marching, jumping jacks or step-jacks","Arm circles + leg swings, 10 each direction"],
  lower:["Bodyweight squats × 10 (hold the Smith bar for balance)","Hip airplanes or hip openers × 5 each side","Glute bridges × 12","Walking lunges × 6 each leg"],
  upper:["Band pull-aparts or light cable face pulls × 15","Scap push-ups on the Smith bar × 10","Light cable rows × 12 (pin 20–30)","Shoulder dislocates with a band or broomstick × 10"],
  hinge:["Cat–cow × 8","Good mornings with no weight × 10","Hamstring sweeps × 8 each","Glute bridges × 12"],
  cardio:["Jog in place 60 s","Skips / high knees 2 × 20 s","Lateral shuffles 2 × 20 s","Inchworms × 5"],
  flex:["Easy breathing 1 min","Neck and shoulder rolls","Gentle cat–cow × 8"]
};
const COOL = {
  lower:["Couch / hip-flexor stretch 45 s each side","Pigeon 45 s each side","Standing hamstring fold 45 s","Calf stretch on the foot plate 30 s each"],
  upper:["Chest stretch on an upright 30 s each side","Hanging lat stretch 2 × 20 s","Cross-body shoulder stretch 30 s each","Triceps overhead stretch 30 s each"],
  full:["Child's pose 60 s","Supine twist 30 s each side","Couch stretch 30 s each side","Box breathing 1 min"],
  cardio:["Walk 2 min to bring heart rate down","Standing quad stretch 30 s each","Downward dog 45 s","Box breathing 1 min"]
};

/* =====================================================================
   4. STORE — localStorage persistence + export/import
   Everything lives under one key. All weights are stored in lb internally.
   ===================================================================== */
const KEY="b52planner.v1";
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const today=()=>{const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
function blankState(){ return {version:2,accepted:false,theme:"dark",activeId:null,profiles:[],plans:{},saved:{},logs:[],bw:[],sessions:{},beepVol:0.6}; }
let state=blankState();

/* ---- Safe storage layer ----
   localStorage can throw (or be missing) in private windows, sandboxed previews, or locked-down browsers,
   and just *accessing* window.localStorage can throw a SecurityError. So every access goes through here.
   If it doesn't work we silently fall back to memory (data lasts until the tab is closed) and show a banner. */
const STORE={ok:true,why:"",mem:{}};
function storeProbe(){
  try{ const ls=window.localStorage, k="__b52probe"; ls.setItem(k,"1"); ls.removeItem(k); STORE.ok=true; }
  catch(e){ STORE.ok=false; STORE.why=(e&&e.name)||"unavailable"; }
}
function sGet(k){ if(STORE.ok){ try{ return window.localStorage.getItem(k); }catch(e){ STORE.ok=false; STORE.why=(e&&e.name)||"unavailable"; } } return Object.prototype.hasOwnProperty.call(STORE.mem,k)?STORE.mem[k]:null; }
function sSet(k,v){ if(STORE.ok){ try{ window.localStorage.setItem(k,v); return true; }catch(e){ STORE.ok=false; STORE.why=(e&&e.name)||"quota"; } } STORE.mem[k]=v; return false; }
function sDel(k){ delete STORE.mem[k]; try{ window.localStorage.removeItem(k); }catch(e){} }
/** Sex is Male or Female only. Older saves or imported backups may hold another value (e.g. "other"): fall back to the default ("male"). */
function normSex(st){
  let n=0;
  if(st&&Array.isArray(st.profiles)) st.profiles.forEach(p=>{ if(p&&typeof p==="object"&&p.sex!=="male"&&p.sex!=="female"){ p.sex="male"; n++; } });
  return n;
}
function load(){
  try{ const raw=sGet(KEY); if(raw){ state=Object.assign(blankState(),JSON.parse(raw)); if(!state.saved) state.saved={}; let fixed=0; try{ fixed=normSex(state); }catch(e){} try{ if(repairLogs()) fixed++; }catch(e){} if(fixed) setTimeout(save,0); return true; } }
  catch(e){ console.warn("Could not read saved data",e); }
  return false;
}
/* ---- Logged-set limits (stored weights are lb; reps can be seconds on timed moves) ---- */
const SETLIM={w:1000,reps:600,rpe:[1,10]};
function setValueError(k,v,unit){
  if(v===""||v==null) return "";
  if(!isFinite(v)) return "Enter a number.";
  if(k==="w"){ const max=unit==="kg"?Math.round(SETLIM.w/2.2046):SETLIM.w; if(v<0) return "Weight can't be negative."; if(v>max) return `Weight looks too high (max ${max} ${unit||"lb"}).`; }
  if(k==="reps"){ if(v<0) return "Reps can't be negative."; if(+v===0) return "Reps can't be 0. Type how many you did, or clear the box."; if(v>SETLIM.reps) return `That's more than ${SETLIM.reps} reps/seconds. Check the number.`; if(Math.round(v)!==+v) return "Reps must be a whole number."; }
  if(k==="rpe"&&(v<SETLIM.rpe[0]||v>SETLIM.rpe[1])) return "Effort (RPE) goes from 1 to 10.";
  return "";
}
/** Drop impossible values from saved logs (older builds accepted -50 lb or 99,999 reps). */
function repairLogs(){
  let n=0;
  (state.logs||[]).forEach(l=>(l.ex||[]).forEach(e=>(e.sets||[]).forEach(x=>{
    if(x.w!==""&&x.w!=null&&(!isFinite(+x.w)||+x.w<0||+x.w>SETLIM.w)){ x.w=0; x.bad=1; n++; }
    if(!isFinite(+x.reps)||+x.reps<0||+x.reps>SETLIM.reps){ x.reps=0; x.bad=1; n++; }
    if(x.rpe!==""&&x.rpe!=null&&(!isFinite(+x.rpe)||+x.rpe<1||+x.rpe>10)){ x.rpe=""; n++; }
  })));
  return n;
}
function save(){ const was=STORE.ok; const ok=sSet(KEY,JSON.stringify(state)); if(was&&!ok&&typeof renderStoreBanner==="function") renderStoreBanner(); return ok; }
const active=()=>state.profiles.find(p=>p.id===state.activeId)||null;
const planOf=pid=>state.plans[pid]||null;

/* =====================================================================
   5. ENGINE — plan generation, loads, durations, progression
   ===================================================================== */
// Small seeded RNG so a plan is reproducible from its seed, and "Regenerate" gives a fresh mix.
function rng(seed){ let s=seed>>>0||1; return ()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return ((s>>>0)%10000)/10000; }; }
const HARD = new Set(["pullup","chinup","neutral_pullup","rack_dip","smith_good_morning","rack_pull","burpee","squat_jump","skater","hanging_knee_raise","smith_bulgarian","rack_squat"]);
const toKg=lb=>lb/2.2046, toLb=kg=>kg*2.2046;
const LEVELS=["beginner","intermediate","advanced"];
const GOALS=[["fat","Fat loss"],["muscle","Muscle gain"],["strength","Strength"],["endurance","Endurance"]];

/** Rep / set / rest / tempo / RPE prescription for an item. */
function prescribe(style,day,role,ex,profile){
  const lvl=profile.level, goals=profile.goals||[], inten=(profile.custom||{}).intensity||0;
  let r;
  const base={beginner:7,intermediate:7.5,advanced:8}[lvl];
  if(day.type==="hiit"){                      // timed stations
    const w={beginner:[30,30],intermediate:[40,20],advanced:[45,15]}[lvl];
    r={fmt:"timed",sets:1,work:w[0],rest:w[1],lo:0,hi:0,tempo:"",rpe:base+0.5};
  } else if(style==="strength"){
    if(role==="main") r={sets:lvl==="beginner"?3:4,lo:lvl==="beginner"?6:lvl==="advanced"?3:4,hi:lvl==="beginner"?8:lvl==="advanced"?5:6,rest:lvl==="beginner"?120:180,tempo:"2-0-1",rpe:base};
    else if(role==="sec") r={sets:3,lo:6,hi:8,rest:120,tempo:"2-0-1",rpe:base};
    else r={sets:3,lo:10,hi:15,rest:60,tempo:"2-0-1",rpe:base+0.5};
  } else if(style==="girvan"){
    r={sets:role==="main"&&(+profile.minutes||45)>50?4:3,lo:role==="main"?8:10,hi:role==="main"?10:12,rest:role==="main"?90:60,tempo:"3-1-1",rpe:base+0.5};
  } else if(style==="p90x"){
    r={fmt:"circuit",sets:lvl==="beginner"?2:3,lo:8,hi:12,rest:20,tempo:"2-0-1",rpe:base};
    if(role==="core") Object.assign(r,{lo:12,hi:20});
  } else if(style==="functional"){
    r={sets:3,lo:role==="main"?6:8,hi:role==="main"?8:12,rest:role==="main"?75:45,tempo:"2-0-X",rpe:base};
    if(day.type==="circuit") r.fmt="circuit";
  } else if(style==="ulf"){ // Upper / Lower / Full: hypertrophy, rest kept moderate so the supersets fit in 45 min
    r={sets:3,lo:role==="main"?6:8,hi:role==="main"?10:12,rest:role==="main"?75:60,tempo:"2-0-1",rpe:base+0.5};
    if(role==="sec") Object.assign(r,{rest:45});
    if(role==="acc") Object.assign(r,{sets:3,lo:10,hi:15,rest:30});
    if(lvl==="beginner") r.sets=3;
  } else { // bodybuilding
    r={sets:role==="main"?4:3,lo:role==="main"?6:8,hi:role==="main"?10:12,rest:role==="main"?120:75,tempo:"2-1-1",rpe:base+0.5};
    if(role==="acc") Object.assign(r,{lo:10,hi:15,rest:60});
  }
  r.fmt=r.fmt||"straight";
  // goal modifiers (mild — the style stays in charge)
  if(r.fmt!=="timed"){
    if(goals.includes("endurance")&&!goals.includes("strength")){ r.lo=Math.max(r.lo,12); r.hi=Math.max(r.hi,18); r.rest=Math.max(30,r.rest-30); }
    if(goals.includes("fat")) r.rest=Math.max(30,r.rest-15);
    if(goals.includes("strength")&&role==="main"&&style!=="strength"&&style!=="p90x"){ r.lo=Math.max(4,r.lo-2); r.hi=Math.max(6,r.hi-2); r.rest+=30; }
    if(ex.p==="core"||ex.p==="carry"||ex.p==="rotation"){ if(ex.ld.t==="bw"&&/plank|hang|march/.test(ex.id)){ r.work=lvl==="beginner"?20:lvl==="advanced"?45:30; r.lo=0; r.hi=0; } }
    if(ex.p==="calves"){ r.lo=Math.max(r.lo,10); r.hi=Math.max(r.hi,15); }
    if(ex.p==="plyo"&&ex.ld.t==="bw"){ r.work=lvl==="beginner"?20:lvl==="advanced"?40:30; r.lo=0; r.hi=0; }
  }
  if(lvl==="beginner"&&r.sets>3) r.sets=3;
  r.rpe=Math.min(9.5,Math.max(5,r.rpe+(inten*0.5)));
  if(lvl==="beginner") r.rpe=Math.min(r.rpe,8);
  return r;
}

/** Pick an exercise for a slot. */
/** Hypertrophy quality of each exercise (higher = better muscle-building choice for its pattern).
    Loaded, stable, deep-stretch movements score highest; unloaded or awkward options score low. */
const HYPER_Q={
  smith_squat:3,smith_front_squat:2.5,rack_squat:1.5,smith_sumo_squat:1.5,lm_squat:1,cable_goblet:1,db_goblet_squat:1.5,bw_squat:-3,
  smith_bulgarian:2.5,db_bulgarian:3,smith_rev_lunge:2,db_reverse_lunge:2.5,smith_split_squat:2,cable_rev_lunge:1.5,lm_rev_lunge:1.5,bw_lunge:-1,
  smith_rdl:3,db_rdl:3,cable_rdl:2,lm_rdl:2,cable_pull_through:1.5,smith_good_morning:0.5,rack_pull:1,
  smith_hip_thrust:3,cable_kickback:1,glute_bridge:-1,
  smith_incline:3,smith_bench:3,db_incline_press:3,db_flat_press:3,cable_press:1.5,cable_1arm_press:1,smith_close_grip:1.5,rack_dip:1.5,pushup:-1.5,smith_incline_pushup:-1.5,
  smith_ohp:2.5,db_shoulder_press:3,db_arnold_press:2,cable_shoulder_press:2,lm_press:1.5,smith_shoulder_shrug_press:0.5,
  lat_pulldown:3,pullup:2.5,neutral_pullup:2.5,chinup:2.5,cable_1arm_pulldown:2,cable_straight_arm:2,pullup_negative:-1,
  cable_seated_row:3,db_chest_supported_row:3,smith_row:2,cable_1arm_row:2.5,db_one_arm_row:2.5,lm_row:2,lm_meadows:2,smith_inverted_row:0.5,
  fly_mid:2.5,fly_low_high:2.5,fly_high_low:2,
  cable_lateral:3,db_lateral_raise:3,cable_rear_delt:2.5,db_rear_delt_fly:2.5,cable_face_pull:2.5,cable_y_raise:1,smith_upright_row:0.5,cable_upright_row:0.5,rack_band_pullapart:0.5,
  ez_curl:3,db_incline_curl:3,cable_bayesian:3,cable_curl:2.5,db_curl:2.5,ez_preacher_curl:2.5,db_hammer_curl:2,cable_hammer:2,cable_high_curl:1.5,ez_reverse_curl:0,
  cable_oh_triceps:3,ez_oh_extension:3,ez_skullcrusher:3,cable_pushdown:2.5,
  smith_calf:3,db_calf_raise:2.5,smith_shrug:2,db_shrug:2
};
const HYPERTROPHY_STYLES=new Set(["bodybuilding","girvan","ulf"]);
function pickEx(pattern,ctx,prefer){
  const cust=ctx.cust, fav=new Set(cust.favorites||[]), exc=new Set(cust.excluded||[]);
  // a slot may name an exact exercise (fixed programs); use it unless the user skipped it
  if(prefer&&EX[prefer]&&!exc.has(prefer)&&!ctx.dayUsed.has(prefer)) return EX[prefer];
  if(prefer&&EX[prefer]) prefer=null;
  let c=LIBRARY.filter(e=>e.p===pattern&&!exc.has(e.id));
  if(!c.length) c=LIBRARY.filter(e=>e.p===pattern);
  if(ctx.hiit) c=c.filter(e=>e.ld.t!=="bar"&&!["smith_rdl","smith_hip_thrust","smith_bench","smith_incline","smith_ohp"].includes(e.id)).concat([]);
  if(!c.length) c=LIBRARY.filter(e=>e.p===pattern);
  const scored=c.map(e=>{
    let s=ctx.rand()*2;
    if(fav.has(e.id)) s+=6;
    if(prefer&&e.st===prefer) s+=4;
    if(prefer==="smith"&&e.ld.t==="bw") s-=4;
    s-=(ctx.used[e.id]||0)*3;
    if(ctx.dayUsed.has(e.id)) s-=50;
    if(ctx.level==="beginner"&&HARD.has(e.id)) s-=5;
    if(ctx.level==="advanced"&&HARD.has(e.id)) s+=1;
    if(e.ld.t==="bar") s-=1.5;                   // needs your own Olympic bar
    if(ctx.hyper){ s+=(HYPER_Q[e.id]||0)*1.1; if(e.ld.t==="bw"&&!["pullup","chinup","neutral_pullup","rack_dip"].includes(e.id)) s-=2; }
    else if(!ctx.hiit&&e.ld.t==="bw"&&!["pullup","chinup","neutral_pullup","rack_dip"].includes(e.id)) s-=1.5;
    return [s,e];
  }).sort((a,b)=>b[0]-a[0]);
  return scored[0][1];
}
/** Same-pattern alternatives (for swapping and weekly rotation). */
function altsFor(exId,cust,n){
  const e=EX[exId], exc=new Set((cust&&cust.excluded)||[]);
  return LIBRARY.filter(x=>x.p===e.p&&x.id!==exId&&!exc.has(x.id)).map(x=>x.id).slice(0,n||99);
}

/** Superset accessory pairs (different muscles, e.g. biceps + triceps, side delts + rear delts, calves + abs)
    so a day keeps its hypertrophy volume inside the time budget. Main lifts stay straight sets. */
function pairAccessories(day){
  const cand=day.items.filter(x=>x.role==="acc"&&!x.core&&x.fmt==="straight");
  let g=0;
  for(let j=0;j+1<cand.length;j+=2){
    const a=cand[j], b=cand[j+1];
    if(day.items.indexOf(b)!==day.items.indexOf(a)+1) continue;       // only pair neighbours
    const L=String.fromCharCode(65+(g++));
    a.fmt="superset"; a.grp=L+"1"; b.fmt="superset"; b.grp=L+"2";
  }
}

/** Generate a full plan for a profile. */
function generatePlan(profile,seed){
  seed=seed||Math.floor(Math.random()*1e9);
  const cust=profile.custom||{}, style=profile.style||"bodybuilding";
  const rand=rng(seed), used={};
  const tpls=styleDays(style,Math.min(6,Math.max(2,profile.days|0||3)),cust);
  const days=tpls.map((t,i)=>{
    const day={id:uid(),name:t.name,focus:t.focus,type:t.type,tpl:t.tpl,items:[],flex:null};
    if(t.type==="flex"){ day.flex=FLEX.slice(); }
    const ctx={cust,rand,used,dayUsed:new Set(),level:profile.level,hiit:t.type==="hiit",hyper:HYPERTROPHY_STYLES.has(style)&&t.type!=="hiit"};
    const coreOn=cust.core!==false;
    t.slots.forEach(([pat,role,prefer,ss],si)=>{
      if(coreOn&&role==="core") return;     // replaced by the core finisher at the end of the day
      const ex=pickEx(pat,ctx,prefer); ctx.dayUsed.add(ex.id); used[ex.id]=(used[ex.id]||0)+1;
      const rx=prescribe(style,t,role,ex,profile);
      const item=Object.assign({uid:uid(),exId:ex.id,role},rx);
      if(ss) item.ss=ss;
      // weekly rotation alternatives (muscle confusion) for styles that rotate
      if(STYLES[style].rotate) item.alts=altsFor(ex.id,cust).sort(()=>rand()-.5).slice(0,2);
      day.items.push(item);
    });
    // supersets for Girvan-inspired and functional strength days: pair accessories A1/A2, B1/B2...
    if((style==="girvan"||style==="functional")&&t.type==="strength"){
      let g=0; const rest=day.items.filter(x=>x.role!=="main");
      for(let j=0;j+1<rest.length;j+=2){ const L=String.fromCharCode(65+(++g)); rest[j].fmt="superset"; rest[j].grp=L+"1"; rest[j+1].fmt="superset"; rest[j+1].grp=L+"2"; }
      if(style==="girvan"){ const last=[...day.items].reverse().find(x=>["delts","biceps","triceps","fly","calves","glute"].includes(EX[x.exId].p)); if(last) last.drop=true; }
    }
    if(day.items.some(x=>x.ss)){    // explicit superset groups from the day template
      const groups={}; day.items.forEach(x=>{ if(x.ss) (groups[x.ss]=groups[x.ss]||[]).push(x); });
      Object.keys(groups).forEach(g=>{ if(groups[g].length>1) groups[g].forEach((x,j)=>{ x.fmt="superset"; x.grp=g+(j+1); }); });
      day.items.forEach(x=>{ delete x.ss; });
    } else if((style==="bodybuilding"||style==="strength")&&t.type==="strength") pairAccessories(day);
    if(style==="bodybuilding"){ const last=[...day.items].reverse().find(x=>x.role==="acc"); if(last&&profile.level!=="beginner") last.drop=true; }
    // optional cardio finisher (cardio toggle on, and goals include fat loss/endurance)
    day.finisher=(cust.cardio!==false&&t.type!=="flex"&&t.type!=="hiit"&&((profile.goals||[]).some(g=>g==="fat"||g==="endurance")||style==="p90x"))?finisherFor(profile,rand):null;
    if(coreOn) addCoreFinisher(day,i,profile,ctx);
    day.warmup=warmupFor(day,style); day.cooldown=cooldownFor(day,cust,style);
    day.rounds=t.type==="circuit"||t.type==="hiit"?roundsFor(profile,t.type):null;
    return day;
  });
  const weeks={beginner:4,intermediate:5,advanced:6}[profile.level]||5;
  const plan={id:uid(),profileId:profile.id,style,seed,created:today(),weeks,currentWeek:1,days,name:STYLES[style].inspired+" · "+days.length+" days"};
  days.forEach(d=>fitToTime(d,profile,plan));
  days.forEach(d=>fitToTime(d,profile,plan));
  boostChestAndRearDelts(plan,profile);
  return plan;
}
/** 45-min hypertrophy weeks of 2-4 days: bring direct chest work up to about 9-10 sets,
    and give Bodybuilding Upper/Lower a direct rear-delt set or two, without passing the time budget.
    Room is made by trimming spare back sets (never below 2) before anything else. */
function boostChestAndRearDelts(plan,profile){
  const budget=+profile.minutes||45;
  if(!HYPERTROPHY_STYLES.has(plan.style)||budget<45||budget>50||plan.days.length>4) return;
  const direct=(m)=>plan.days.reduce((s,d)=>s+d.items.filter(i=>!i.core&&EX[i.exId].m[0]===m).reduce((a,i)=>a+i.sets,0),0);
  const est=(d)=>estimateDay(d,plan,1,profile);
  const chestItems=()=>plan.days.flatMap(d=>d.items.filter(i=>!i.core&&EX[i.exId].m[0]==="chest"&&i.fmt!=="timed").map(i=>({d,i})));
  const freeRoom=(d,need)=>{
    let guard=0;
    while(est(d)>need&&guard++<6){
      const back=d.items.filter(i=>!i.core&&["lats","back"].includes(EX[i.exId].m[0])&&i.sets>2).sort((a,b)=>b.sets-a.sets)[0];
      if(back){ back.sets--; continue; }
      const dropSet=d.items.find(i=>i.drop);
      if(dropSet){ dropSet.drop=false; continue; }
      let cut=false;
      d.items.forEach(i=>{ if(!i.core&&i.role!=="main"&&i.rest>30){ i.rest-=15; cut=true; } });
      if(cut) continue;
      break;
    }
  };
  let guard=0;
  while(direct("chest")<10&&guard++<12){
    const cands=chestItems().filter(x=>x.i.sets<5).sort((a,b)=>a.i.sets-b.i.sets||est(a.d)-est(b.d));
    if(!cands.length) break;
    let placed=false;
    for(const {d,i} of cands){
      const before=i.sets; i.sets++;
      if(est(d)>budget+1) freeRoom(d,budget+1);
      if(est(d)<=budget+1){ placed=true; break; }
      i.sets=before;
    }
    if(!placed) break;
  }
  // still short (e.g. a 2-day Upper/Lower week with one chest exercise): add a cable fly after the chest press
  guard=0;
  while(direct("chest")<9&&guard++<3){
    const days=plan.days.filter(d=>d.type==="strength"&&d.items.some(i=>!i.core&&EX[i.exId].m[0]==="chest")&&!d.items.some(i=>i.exId==="fly_mid"));
    if(!days.length) break;
    days.sort((a,b)=>est(a)-est(b));
    const d=days[0];
    const press=d.items.filter(i=>!i.core&&EX[i.exId].m[0]==="chest").pop();
    const rx=prescribe(plan.style,d,"acc",EX.fly_mid,profile);
    const fly=Object.assign({uid:uid(),exId:"fly_mid",role:"acc"},rx,{sets:3,rest:Math.min(rx.rest||45,45)});
    d.items.splice(d.items.indexOf(press)+1,0,fly);
    if(press.fmt==="straight"){ press.fmt="superset"; press.grp="F1"; fly.fmt="superset"; fly.grp="F2"; }
    freeRoom(d,budget+1);
    let g=0;
    while(est(d)>budget+1&&fly.sets>2&&g++<2) fly.sets--;
    if(est(d)>budget+1){ d.items.splice(d.items.indexOf(fly),1); break; }
  }
  // one more chest set on an added fly when the week is still under 9 and the day has room
  guard=0;
  while(direct("chest")<9&&guard++<3){
    const fly=plan.days.flatMap(d=>d.items.filter(i=>i.exId==="fly_mid"&&i.sets<4).map(i=>({d,i})))[0];
    if(!fly) break;
    fly.i.sets++;
    if(est(fly.d)>budget+1) freeRoom(fly.d,budget+1);
    if(est(fly.d)>budget+1){
      const arm=fly.d.items.filter(i=>!i.core&&["biceps","triceps"].includes(EX[i.exId].m[0])&&i.sets>2).sort((a,b)=>b.sets-a.sets)[0];
      if(arm) arm.sets--;
    }
    if(est(fly.d)>budget+1){ fly.i.sets--; break; }
  }
  // Bodybuilding Upper/Lower: add a direct rear-delt fly on an Upper day when it fits
  if(plan.style==="bodybuilding"&&(profile.custom||{}).split==="ul"){
    const ups=plan.days.filter(d=>d.type==="strength"&&/upper/i.test(d.name)&&!d.items.some(i=>EX[i.exId].m[0]==="rear delts"));
    for(const d of ups){
      const lat=d.items.find(i=>i.exId==="db_lateral_raise")||d.items.filter(i=>!i.core).pop();
      const rx=prescribe(plan.style,d,"acc",EX.db_rear_delt_fly,profile);
      const fly=Object.assign({uid:uid(),exId:"db_rear_delt_fly",role:"acc"},rx,{sets:2,rest:Math.min(rx.rest||45,45)});
      d.items.splice(d.items.indexOf(lat)+1,0,fly);
      freeRoom(d,budget+1);
      if(est(d)>budget+1&&lat.fmt==="superset"&&lat.grp){
        // superset the rear-delt fly with the lateral raise: the pair shares one rest
        const mate=d.items.find(x=>x!==lat&&x.grp&&x.grp[0]===lat.grp[0]);
        fly.fmt="superset"; fly.grp=lat.grp;
        if(lat.grp[1]==="2"){ fly.grp=lat.grp[0]+"2"; }
        freeRoom(d,budget+1);
      }
      if(est(d)>budget+1){ d.items.splice(d.items.indexOf(fly),1); if(fly.grp){ const mates=d.items.filter(x=>x.grp&&x.grp[0]===fly.grp[0]); if(mates.length<2) mates.forEach(x=>{ x.fmt="straight"; delete x.grp; }); } }
    }
  }
}
/* ---------- Core finisher: 2-3 moves, ~5-8 min, at the end of every workout day ----------
   Categories rotate across the week. Heavy squat/deadlift days get a lighter finisher
   (2 moves, 2 sets, no loaded flexion like cable crunches). */
const CORE_CATS={
  antiext:{label:"Anti-extension",ids:["plank","lm_rollout","dead_bug"]},
  rot:{label:"Rotation / anti-rotation",ids:["cable_pallof","cable_chop_high","cable_chop_low","lm_rotation","side_plank"]},
  flex:{label:"Lower abs / flexion",ids:["hanging_knee_raise","hanging_leg_raise","cable_crunch"]}
};
const CORE_ROTA=[["antiext","rot","flex"],["rot","flex","antiext"],["flex","antiext","rot"]];
const CORE_HOLD=/plank/;
function isHeavyLowerDay(day){
  return day.type==="strength"&&day.items.some(it=>it.role==="main"&&EX[it.exId]&&(EX[it.exId].p==="squat"||EX[it.exId].p==="hinge"));
}
function coreRx(ex,light,lvl){
  const sets=light||lvl==="beginner"?2:3;
  const r={fmt:"straight",sets,lo:10,hi:12,rest:30,tempo:"",rpe:light?6.5:7,role:"core",core:true};
  if(CORE_HOLD.test(ex.id)){ r.work=lvl==="beginner"?20:lvl==="advanced"?45:30; r.lo=0; r.hi=0; }
  else if(ex.p==="rotation"){ r.lo=8; r.hi=10; }                       // per side
  else if(ex.id==="hanging_leg_raise"||ex.id==="lm_rollout"){ r.lo=lvl==="advanced"?8:6; r.hi=lvl==="advanced"?12:10; }
  if(light){ r.lo=Math.min(r.lo,8)||0; r.hi=Math.min(r.hi,10)||0; if(r.work) r.work=Math.min(r.work,30); }
  return r;
}
function addCoreFinisher(day,i,profile,ctx){
  const light=isHeavyLowerDay(day)||day.type==="flex", lvl=profile.level;
  const exc=new Set((ctx.cust.excluded||[]).concat(lvl==="beginner"?["hanging_leg_raise"]:[]));
  if(light) exc.add("cable_crunch");                                    // no heavy loaded flexion after squats/deadlifts
  if(day.type==="flex"){ ["cable_pallof","cable_chop_high","cable_chop_low","lm_rotation","cable_crunch","lm_rollout"].forEach(x=>exc.add(x)); }
  const hyperDay=HYPERTROPHY_STYLES.has(profile.style)&&day.type==="strength"&&(+profile.minutes||45)<=50;
  const ulfDay=profile.style==="ulf";
  const n=ulfDay?2:light||hyperDay||(+profile.minutes||45)<40?2:3;      // hypertrophy days at ≤50 min keep 2 core moves so lifting volume fits
  const cats=CORE_ROTA[i%CORE_ROTA.length].slice(0,n);
  day.items=day.items.filter(it=>!it.core);
  cats.forEach(c=>{
    const pool=CORE_CATS[c].ids.filter(id=>EX[id]&&!exc.has(id)&&!ctx.dayUsed.has(id));
    if(!pool.length) return;
    const fav=new Set(ctx.cust.favorites||[]);
    const scored=pool.map(id=>({id,s:ctx.rand()*2+(fav.has(id)?6:0)-(ctx.used[id]||0)*3})).sort((a,b)=>b.s-a.s);
    const ex=EX[scored[0].id]; ctx.dayUsed.add(ex.id); ctx.used[ex.id]=(ctx.used[ex.id]||0)+1;
    const rx=coreRx(ex,light,lvl); if(hyperDay) rx.sets=2; if(ulfDay) rx.sets=2;
    day.items.push(Object.assign({uid:uid(),exId:ex.id,cat:c},rx));
  });
  // keep the finisher in the 5-8 min window (lighter days may come in a little under)
  const core=day.items.filter(it=>it.core); let g=0;
  core.forEach(it=>{ if(core.length>=3) it.sets=Math.min(it.sets,2); });
  if(core.length>2&&coreMinutes(core)>8){ const x=core.pop(); day.items.splice(day.items.indexOf(x),1); ctx.dayUsed.delete(x.exId); core.forEach(it=>it.sets=Math.max(it.sets,light||lvl==="beginner"?2:3)); }
  while(coreMinutes(core)>8&&g++<12){ const big=core.filter(it=>it.sets>2).sort((a,b)=>b.sets-a.sets)[0]; if(!big) break; big.sets--; }
  g=0; while(!light&&!hyperDay&&coreMinutes(core)<5&&g++<6){ const sm=core.filter(it=>it.sets<3).sort((a,b)=>a.sets-b.sets)[0]; if(!sm) break; sm.sets++; }
  day.coreLight=light;
}
/** Add the core finisher to an existing plan in place (keeps the user's edits and history). */
function applyCoreFinisher(plan,profile){
  const cust=profile.custom||{}, rand=rng((plan.seed||1)+7), used={};
  plan.days.forEach((day,i)=>{
    day.items=day.items.filter(it=>!it.core&&it.role!=="core");
    const ctx={cust,rand,used,dayUsed:new Set(day.items.map(it=>it.exId)),level:profile.level};
    addCoreFinisher(day,i,profile,ctx);
    fitToTime(day,profile,plan);
  });
}
const planHasCore=plan=>plan.days.some(d=>d.items.some(i=>i.core));
/** Remove the core finisher from a plan in place (keeps edits and logs). */
/** After the plan's exercises change, restart an untouched in-progress workout so Today matches. */
function syncCoreSession(pid){ const ss=state.sessions[pid]; if(ss&&!ss.ex.some(e=>e.sets.some(x=>x.done||x.reps!==""))) delete state.sessions[pid]; }
function removeCoreFinisher(plan){ plan.days.forEach(day=>{ day.items=day.items.filter(it=>!it.core); delete day.coreLight; }); }
function coreMinutes(items){
  return items.filter(i=>i.core).reduce((m,i)=>{
    const reps=(i.lo+i.hi)/2||0, work=i.work||reps*(EX[i.exId]&&EX[i.exId].p==="rotation"?6:3);
    return m+(i.sets*(work+i.rest)+30)/60;
  },0);
}
function roundsFor(profile,type){ return {beginner:2,intermediate:3,advanced:4}[profile.level]; }
function finisherFor(profile,rand){
  const pool=LIBRARY.filter(e=>e.tags.includes("cardio")&&e.ld.t==="bw");
  const a=pool[Math.floor(rand()*pool.length)], b=pool[Math.floor(rand()*pool.length)];
  const w={beginner:"20 s on / 40 s off × 4",intermediate:"30 s on / 30 s off × 6",advanced:"40 s on / 20 s off × 8"}[profile.level];
  return {min:{beginner:4,intermediate:6,advanced:8}[profile.level],text:`Finisher: alternate ${a.n} and ${b===a?"High Knees":b.n}, ${w}.`};
}
function dayEmphasis(day){
  const pats=day.items.map(i=>EX[i.exId].p);
  if(day.type==="flex") return "flex";
  if(day.type==="hiit") return "cardio";
  const lower=pats.filter(p=>["squat","lunge","hinge","glute","calves"].includes(p)).length;
  const upper=pats.filter(p=>["hpush","vpush","hpull","vpull","fly","delts","biceps","triceps","traps"].includes(p)).length;
  return lower>upper*1.5?(pats.filter(p=>p==="hinge"||p==="glute").length>pats.filter(p=>p==="squat"||p==="lunge").length?"hinge":"lower"):upper>lower*1.5?"upper":"full";
}
function warmupFor(day,style){
  const em=dayEmphasis(day);
  if(em==="flex") return WARM.flex.slice();
  const w=WARM.general.slice();
  if(style==="ulf"){ const main=day.items.find(i=>i.role==="main"); if(main){ const e=EX[main.exId]; w.push(`Ramp-up sets on ${e.n}: easy × 10, then a medium effort × 5`); } return w; }
  if(em==="lower"||em==="hinge") w.push(...WARM[em].slice(0,3));
  else if(em==="upper") w.push(...WARM.upper.slice(0,3));
  else if(em==="cardio") w.push(...WARM.cardio.slice(0,3));
  else w.push(WARM.lower[0],WARM.upper[0],WARM.hinge[3]);
  const main=day.items.find(i=>i.role==="main");
  if(main&&day.type!=="hiit"){ const e=EX[main.exId]; w.push(`Ramp-up sets on ${e.n}: ${e.ld.t==="smith"?"empty Smith bar (≈40 lb) × 10, then about 50% × 6, then 75% × 3":e.ld.t==="cable"||e.ld.t==="cable2"?"light pin × 12, then a medium pin × 6":"easy × 10, then a medium effort × 5"}`); }
  return w;
}
function cooldownFor(day,cust,style){
  const em=dayEmphasis(day);
  const c=(em==="lower"||em==="hinge")?COOL.lower:em==="upper"?COOL.upper:em==="cardio"?COOL.cardio:COOL.full;
  if(style==="ulf") return c.slice(0,1);   // 45-min Upper / Lower / Full keeps one stretch so the lifting volume fits
  return c.slice(0,cust.flex===false||HYPERTROPHY_STYLES.has(style)?2:4);
}

/** Week-specific numbers for an item (progression block + deload). */
function weekInfo(plan,w){
  const deload=w===plan.weeks;
  const labels=["Base","Build","Overload","Peak","Peak+"];
  return {w,deload,label:deload?"Deload":labels[Math.min(w-1,labels.length-1)]};
}
function itemForWeek(item,plan,w,profile){
  const wi=weekInfo(plan,w), o=Object.assign({},item);
  // rotation: pick variation by week for styles that rotate
  const st=STYLES[plan.style]||{};
  if(st.rotate&&item.alts&&item.alts.length&&!item.locked){
    const vars=[item.exId].concat(item.alts), idx=Math.floor((w-1)/st.rotate)%vars.length;
    o.exId=vars[idx]; o.variation="ABC"[idx];
  }
  if(wi.deload){ o.sets=Math.max(1,Math.round(item.sets*0.6)); o.rpe=6; o.loadPct=0.8; }
  else {
    const cap=profile&&profile.level==="beginner"?8.5:9.5;
    o.rpe=Math.min(cap,item.rpe+Math.min(1.5,(w-1)*0.5));
    if(w>=3&&item.role==="main"&&(profile&&(profile.goals||[]).includes("muscle"))&&item.fmt!=="timed") o.sets=item.sets+1;
    if(item.fmt==="timed"&&w>=3) o.work=(item.work||30)+5;
    o.loadPct=1+(w-1)*0.025;            // ~2.5%/week nudge in suggested ranges
  }
  return o;
}

/** Estimated 1RM factor scaling by profile (sex, level, age). */
function strengthScale(profile,reg){
  const lv={beginner:0.6,intermediate:1,advanced:1.3}[profile.level]||0.8;
  const sx=profile.sex==="female"?(reg==="lower"?0.8:reg==="core"?0.75:0.6):1;
  const a=+profile.age||35, ag=a<18?0.8:a<40?1:a<50?0.95:a<60?0.88:0.8;
  return lv*sx*ag;
}
const round=(v,s)=>Math.round(v/s)*s, floorTo=(v,s)=>Math.floor(v/s)*s;
/** Suggested starting load for an item. Returns {text, value, unit, kind}. Conservative on purpose. */
function suggestLoad(item,profile){
  const ex=EX[item.exId], t=ex.ld.t, kg=profile.unit==="kg";
  const bwLb=+profile.bwLb||170;
  const reps=item.fmt==="timed"?15:(item.hi||10), rir=10-(item.rpe||7.5);
  const e1=ex.ld.r*bwLb*strengthScale(profile,ex.reg);
  let w=e1/(1+(reps+rir)/30)*(profile.level==="beginner"?0.8:0.9)*(item.loadPct||1);
  if(item.fmt==="timed"||item.fmt==="circuit") w*=0.8;
  const lo=w*0.85;
  const span=(a,b,f)=>a===b?f(a):f(a)+"–"+f(b);
  const fmtW=lb=>kg?`${(Math.round(toKg(lb)*2)/2)} kg`:`${Math.round(lb)} lb`;
  if(t==="bw") return {kind:"bw",text:item.fmt==="timed"?"Bodyweight · steady pace":`Bodyweight · stop about ${Math.max(1,Math.round(rir))} reps short of failure (RPE ${item.rpe})`,value:0};
  if(t==="smith"||t==="bar"){
    const bar=t==="smith"?MACHINE.smithBar:MACHINE.olyBar;
    const tot=v=>Math.max(bar,bar+floorTo((v-bar)/2,MACHINE.plateStep)*2);
    const a=tot(lo), b=tot(w), side=x=>(x-bar)/2;
    const label=t==="smith"?"Smith bar ≈40":"Olympic bar 45";
    const per=x=>side(x)<=0?"empty bar":`${kg?Math.round(toKg(side(x))*4)/4+" kg":side(x)+" lb"}/side`;
    return {kind:t,value:Math.round(b),text:`${span(a,b,fmtW)} total · ${label} + ${per(a)} → ${per(b)}`};
  }
  if(t==="db"){
    const step=kg?toLb(2):5, mn=kg?toLb(2):5;
    const d=v=>Math.max(mn,round(v,step));
    const a=d(lo), b=d(w), one=/^db_(goblet|one_arm)/.test(ex.id);
    return {kind:"db",value:b,text:`${span(a,b,fmtW)} ${one?"(one dumbbell)":"per dumbbell"}`};
  }
  if(t==="ez"){
    const bar=MACHINE.ezBar;
    const tot=v=>Math.max(bar,bar+floorTo((v-bar)/2,MACHINE.plateStep)*2);
    const a=tot(lo), b=tot(w), side=x=>(x-bar)/2;
    const per=x=>side(x)<=0?"empty bar":`${kg?Math.round(toKg(side(x))*4)/4+" kg":side(x)+" lb"}/side`;
    return {kind:"ez",value:Math.round(b),text:`${span(a,b,fmtW)} total · EZ curl bar ≈${bar} + ${per(a)} → ${per(b)}`};
  }
  if(t==="lm"){
    const p=v=>Math.max(0,floorTo(v,5));
    return {kind:"lm",value:p(w),text:`${span(p(lo),p(w),x=>x)} lb of plates on the landmine sleeve (start with 0–10 if new)`};
  }
  // cables: effective load at the handle → pin = 2× (2:1 ratio), 10 lb steps, max 170
  const pin=v=>Math.min(MACHINE.stackMax,Math.max(10,round(v*MACHINE.cableRatio,MACHINE.stackStep)));
  const pa=pin(lo), pb=pin(w);
  const both=t==="cable2"?" per stack":"";
  const max=pb>=MACHINE.stackMax?" · stack maxed: slow the tempo or add reps":"";
  return {kind:"cable",value:pb,text:`Pin ${span(pa,pb,x=>x)} lb${both} (≈${span(pa/2,pb/2,x=>Math.round(x))} lb at the handle, 2:1)${max}`};
}
/** Estimated session duration (min). */
function estimateDay(day,plan,w,profile){
  const all=day.items.map(i=>itemForWeek(i,plan,w||1,profile)), coreMin=coreMinutes(all);
  if(day.type==="flex") return Math.round(6+day.flex.length*1.2+4+coreMin);
  let sec=0;
  const items=all.filter(i=>!i.core);
  if(day.type==="hiit"||day.type==="circuit"){
    const per=items.reduce((s,i)=>s+(i.fmt==="timed"?(i.work+i.rest):((i.work||((i.lo+i.hi)/2)*3.5))+20),0);
    const rounds=day.rounds||3;
    sec=per*rounds+(rounds-1)*75;
  } else {
    items.forEach(i=>{
      const reps=(i.lo+i.hi)/2||0, tps=i.tempo?String(i.tempo).split("-").reduce((s,x)=>s+(+x||1),0):3;
      const work=i.work||reps*Math.min(5,Math.max(2.5,tps));
      const rest=i.fmt==="superset"?(i.grp&&i.grp[1]==="1"?20:i.rest):i.rest;   // superset: go straight to the partner, rest after the pair
      sec+=i.sets*(work+rest)+50+(i.drop?40:0);   // 50 s setup/transition per exercise
    });
  }
  const warm=day.warmup?Math.min(8,4+day.warmup.length*0.6):6, cool=day.cooldown?day.cooldown.length*0.8:3;
  return Math.round(sec/60+warm+cool+coreMin+(day.finisher?day.finisher.min:0));
}
/** Superset neighbouring straight-set accessories (or secondaries) that train different muscles. */
function pairForTime(day,roles){
  let g=day.items.filter(x=>x.grp).length?3:0, made=0;
  const body=day.items.filter(x=>!x.core);
  for(let j=0;j+1<body.length;j++){
    const a=body[j], b=body[j+1];
    if(!roles.includes(a.role)||!roles.includes(b.role)||a.fmt!=="straight"||b.fmt!=="straight") continue;
    if(EX[a.exId].m[0]===EX[b.exId].m[0]) continue;
    const L=String.fromCharCode(65+(g++));
    a.fmt="superset"; a.grp=L+"1"; b.fmt="superset"; b.grp=L+"2"; made++; j++;
  }
  return made;
}
/** Trim or extend a day so its estimate fits the profile's time budget.
    Hypertrophy styles protect muscle-building volume: they superset more, shorten rests a little and
    trim the core finisher before they cut working sets, and they keep at least 3 sets per exercise. */
function fitToTime(day,profile,plan){
  const budget=+profile.minutes||45;
  const hyper=plan&&HYPERTROPHY_STYLES.has(plan.style)&&day.type==="strength";
  if(hyper) return fitHyperToTime(day,profile,plan,budget);
  if(plan&&plan.style==="strength"&&day.type==="strength") return fitStrengthToTime(day,profile,plan,budget);
  if(day.type==="flex"){ while(estimateDay(day,plan,1,profile)>budget&&day.flex.length>6) day.flex.pop(); return; }
  let guard=0;
  while(estimateDay(day,plan,1,profile)>budget&&guard++<40){
    if(day.finisher){ day.finisher=null; continue; }
    if(day.rounds&&day.rounds>2){ day.rounds--; continue; }
    const acc=[...day.items].reverse().find(i=>i.role!=="main"&&!i.core&&i.sets>2&&i.fmt!=="timed");
    if(acc){ acc.sets--; continue; }
    const body=day.items.filter(i=>!i.core);
    if(body.length>(body.length<day.items.length?2:3)){ const drop=[...body].reverse().find(i=>i.role!=="main")||body[body.length-1]; day.items.splice(day.items.indexOf(drop),1); continue; }
    const m=day.items.find(i=>!i.core&&i.sets>2); if(m){ m.sets--; continue; }
    const cs=[...day.items].reverse().find(i=>i.core&&i.sets>2); if(cs){ cs.sets--; continue; }   // last resort: lighten core
    const core=day.items.filter(i=>i.core); if(core.length>2){ day.items.splice(day.items.indexOf(core[core.length-1]),1); continue; }
    break;
  }
  guard=0;
  while(estimateDay(day,plan,1,profile)<budget-12&&guard++<6){
    if(day.rounds&&day.rounds<5){ day.rounds++; continue; }
    const m=day.items.find(i=>i.role==="main"&&i.sets<5&&i.fmt!=="timed"); if(m){ m.sets++; continue; }
    const a=day.items.find(i=>i.role!=="main"&&!i.core&&i.sets<4&&i.fmt!=="timed"); if(a){ a.sets++; continue; }
    break;
  }
}
function fitHyperToTime(day,profile,plan,budget){
  const over=()=>estimateDay(day,plan,1,profile)>budget;
  let guard=0;
  const steps=[
    ()=>{ if(day.finisher){ day.finisher=null; return true; } return false; },
    ()=>pairForTime(day,["acc"])>0,
    ()=>{ const c=day.items.filter(i=>i.core); if(c.length>2){ day.items.splice(day.items.indexOf(c[c.length-1]),1); return true; } return false; },
    ()=>{ const c=[...day.items].reverse().find(i=>i.core&&i.sets>2); if(c){ c.sets--; return true; } return false; },
    ()=>{ let ch=false; day.items.forEach(i=>{ if(!i.core&&i.role!=="main"&&i.rest>60){ i.rest-=15; ch=true; } else if(!i.core&&i.role==="main"&&i.rest>90){ i.rest-=15; ch=true; } }); return ch; },
    ()=>pairForTime(day,["sec"])>0,
    ()=>{ const a=[...day.items].reverse().find(i=>i.role==="acc"&&!i.core&&i.sets>3); if(a){ a.sets--; return true; } return false; },
    ()=>{ const a=[...day.items].reverse().find(i=>i.role==="sec"&&!i.core&&i.sets>3); if(a){ a.sets--; return true; } return false; },
    ()=>{ const a=[...day.items].reverse().find(i=>i.role==="main"&&i.sets>3); if(a){ a.sets--; return true; } return false; },
    ()=>{ let ch=false; day.items.forEach(i=>{ if(!i.core&&i.rest>45){ i.rest-=15; ch=true; } }); return ch; },
    // (hypertrophy fitting never drops a planned exercise: every slot covers a muscle)
    ()=>{ if(plan&&plan.style==="ulf"&&budget>35) return false; const body=day.items.filter(i=>!i.core); if(body.length<=4) return false; const sole=i=>{ const m=EX[i.exId].m[0]; return body.filter(x=>EX[x.exId].m[0]===m).length===1; }; const accs=[...body].reverse().filter(i=>i.role==="acc"), secs=[...body].reverse().filter(i=>i.role==="sec"); const drop=accs.find(i=>!sole(i))||secs.find(i=>!sole(i))||(budget<=35?(accs[0]||secs[0]):null); if(!drop) return false; day.items.splice(day.items.indexOf(drop),1); return true; },
    ()=>{ const a=[...day.items].reverse().find(i=>!i.core&&i.sets>2); if(a){ a.sets--; return true; } return false; }
  ];
  const at=steps.map(()=>0);
  while(over()&&guard++<80){
    let did=false;
    for(let k=0;k<steps.length;k++){ if(steps[k]()){ did=true; break; } }
    if(!did) break;
  }
  guard=0;
  const slack=plan&&plan.style==="ulf"?2:10;
  while(estimateDay(day,plan,1,profile)<budget-slack&&guard++<12){
    const cap=plan&&plan.style==="ulf"?4:5;
    const m=day.items.find(i=>i.role==="main"&&i.sets<cap&&i.fmt!=="timed"); if(m){ m.sets++; continue; }
    const a=day.items.find(i=>i.role!=="main"&&!i.core&&i.sets<4&&i.fmt!=="timed"); if(a){ a.sets++; continue; }
    break;
  }
  // a dropped superset partner leaves a lone "A1": make it a straight set again
  day.items.forEach(i=>{ if(i.fmt==="superset"&&i.grp){ const mates=day.items.filter(x=>x.grp&&x.grp[0]===i.grp[0]); if(mates.length<2){ i.fmt="straight"; delete i.grp; } } });
}

/** Strength days: keep the heavy main lifts and their long rests, but make room for muscle-building
    accessories by compacting the core finisher and supersetting accessories before cutting anything. */
function fitStrengthToTime(day,profile,plan,budget){
  const over=()=>estimateDay(day,plan,1,profile)>budget;
  const steps=[
    ()=>{ if(day.finisher){ day.finisher=null; return true; } return false; },
    ()=>{ const c=day.items.filter(i=>i.core); if(c.length>2){ day.items.splice(day.items.indexOf(c[c.length-1]),1); return true; } return false; },
    ()=>{ const c=[...day.items].reverse().find(i=>i.core&&i.sets>2); if(c){ c.sets--; return true; } return false; },
    ()=>pairForTime(day,["acc"])>0,
    ()=>pairForTime(day,["sec","acc"])>0,
    ()=>{ let ch=false; day.items.forEach(i=>{ if(!i.core&&i.role!=="main"&&i.rest>60){ i.rest-=15; ch=true; } }); return ch; },
    ()=>{ let ch=false; day.items.forEach(i=>{ if(!i.core&&i.role==="main"&&i.rest>120){ i.rest-=30; ch=true; } }); return ch; },
    ()=>{ const a=[...day.items].reverse().find(i=>i.role!=="main"&&!i.core&&i.sets>2); if(a){ a.sets--; return true; } return false; },
    ()=>{ const a=[...day.items].reverse().find(i=>i.role==="main"&&i.sets>3); if(a){ a.sets--; return true; } return false; },
    // very short sessions only: drop the last accessory, then allow 2-set work
    ()=>{ const body=day.items.filter(i=>!i.core); if(body.length<=3) return false; const drop=[...body].reverse().find(i=>i.role==="acc")||[...body].reverse().find(i=>i.role==="sec"); if(!drop) return false; day.items.splice(day.items.indexOf(drop),1); return true; },
    ()=>{ const a=[...day.items].reverse().find(i=>!i.core&&i.sets>2); if(a){ a.sets--; return true; } return false; }
  ];
  let guard=0;
  while(over()&&guard++<60){ let did=false; for(const st of steps){ if(st()){ did=true; break; } } if(!did) break; }
  guard=0;
  while(estimateDay(day,plan,1,profile)<budget-12&&guard++<6){
    const a=day.items.find(i=>i.role!=="main"&&!i.core&&i.sets<3&&i.fmt!=="timed"); if(a){ a.sets++; continue; }
    const m=day.items.find(i=>i.role==="main"&&i.sets<5&&i.fmt!=="timed"); if(m){ m.sets++; continue; }
    break;
  }
  day.items.forEach(i=>{ if(i.fmt==="superset"&&i.grp){ const mates=day.items.filter(x=>x.grp&&x.grp[0]===i.grp[0]); if(mates.length<2){ i.fmt="straight"; delete i.grp; } } });
}

/* ---------- progressive overload ---------- */
function lastPerformance(exId,pid,beforeId){
  const logs=state.logs.filter(l=>l.profileId===pid&&l.id!==beforeId).sort((a,b)=>a.date<b.date?1:-1);
  for(const l of logs){ const e=l.ex.find(x=>x.exId===exId&&x.sets.some(s=>s.done)); if(e) return {log:l,entry:e}; }
  return null;
}
/** Suggestion for next time, based on the last session for this exercise. */
function overloadTip(item,profile){
  const lp=lastPerformance(item.exId,profile.id); if(!lp) return null;
  const ex=EX[item.exId], sets=lp.entry.sets.filter(s=>s.done);
  if(!sets.length) return null;
  const topW=Math.max(...sets.map(s=>+s.w||0));
  const hitTop=item.hi>0&&sets.every(s=>(+s.reps||0)>=item.hi&&(!s.rpe||+s.rpe<=item.rpe+0.01));
  const under=item.lo>0&&sets.some(s=>(+s.reps||0)<item.lo);
  let inc=0, how="";
  if(ex.ld.t==="smith"||ex.ld.t==="bar"){ inc=5; how="+5 lb total (a 2.5 lb plate each side)"; }
  else if(ex.ld.t==="cable"||ex.ld.t==="cable2"){ inc=10; how="next pin (+10 lb on the stack ≈ +5 lb at the handle)"; }
  else if(ex.ld.t==="lm"){ inc=5; how="+5 lb on the landmine sleeve"; }
  else if(ex.ld.t==="db"){ inc=5; how="the next dumbbell size up (+5 lb per dumbbell)"; }
  else if(ex.ld.t==="ez"){ inc=5; how="+5 lb total (a 2.5 lb plate each side)"; }
  let text, next=topW;
  if(ex.ld.t==="bw") text=hitTop?"You hit the top of the range. Add 1–2 reps, slow the lowering to 3–4 s, or move to the harder variation.":"Keep going: add a rep per set when you can.";
  else if(hitTop){ text=`Every set hit ${item.hi} reps at or under RPE ${item.rpe}. Add weight: ${how}.`; next=topW+inc; }
  else if(under) text=`Some sets fell below ${item.lo} reps. Keep ${topW} and aim to hit ${item.lo}+ on every set.`;
  else text=`Same weight (${topW}). Add 1 rep per set until every set reaches ${item.hi}.`;
  return {text,next,last:lp.log.date};
}
const epley=(w,r)=>r>0?w*(1+r/30):0;
/** Effective load for 1RM math: Smith/bar = total, cable = pin ÷ 2, landmine = plates. */
function effLoad(ex,w){ return (ex.ld.t==="cable"||ex.ld.t==="cable2")?w/MACHINE.cableRatio:w; }

/* ---------- plan sharing (separate from full backup) ---------- */
// Compact share payload: style, customization, and per-day items. No logs, no profile data.
function planToShare(plan,profile){
  return {t:"b52plan",v:1,name:plan.name,style:plan.style,weeks:plan.weeks,
    custom:{intensity:(profile.custom||{}).intensity||0,cardio:(profile.custom||{}).cardio!==false,core:(profile.custom||{}).core!==false,flex:(profile.custom||{}).flex!==false,split:(profile.custom||{}).split||"auto"},
    level:profile.level,minutes:profile.minutes,
    days:plan.days.map(d=>({n:d.name,f:d.focus,ty:d.type,r:d.rounds,fl:d.flex?d.flex.length:0,fin:d.finisher?d.finisher.text:"",wu:d.warmup,cd:d.cooldown,
      i:d.items.map(i=>[i.exId,i.sets,i.lo,i.hi,i.rest,i.tempo||"",i.rpe,i.fmt,i.grp||"",i.work||0,i.drop?1:0,(i.alts||[]).join(","),i.role,i.locked?1:0,i.core?(i.cat||"c"):""])}))};
}
function shareToPlan(sh,profileId){
  validateShare(sh);
  const days=sh.days.map(d=>({id:uid(),name:String(d.n||"Day"),focus:String(d.f||""),type:d.ty||"strength",rounds:d.r||null,
    flex:d.ty==="flex"?FLEX.slice(0,d.fl||FLEX.length):null,finisher:d.fin?{text:d.fin,min:6}:null,warmup:d.wu||[],cooldown:d.cd||[],
    items:(d.i||[]).filter(a=>EX[a[0]]).map(a=>({uid:uid(),exId:a[0],sets:+a[1]||3,lo:+a[2]||0,hi:+a[3]||0,rest:+a[4]||60,tempo:a[5],rpe:+a[6]||7.5,fmt:a[7]||"straight",grp:a[8]||undefined,work:+a[9]||undefined,drop:!!a[10],alts:a[11]?a[11].split(",").filter(x=>EX[x]):undefined,role:a[12]||"acc",locked:!!a[13],core:a[14]?true:undefined,cat:a[14]&&a[14]!=="c"?a[14]:undefined}))}));
  return {id:uid(),profileId,style:STYLES[sh.style]?sh.style:"bodybuilding",seed:0,created:today(),weeks:Math.min(6,Math.max(4,+sh.weeks||5)),currentWeek:1,days,name:(sh.name||"Shared plan")+" (shared)",shared:true};
}
const b64u={enc:u8=>{let s=""; u8.forEach(b=>s+=String.fromCharCode(b)); return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");},
  dec:str=>{str=str.replace(/-/g,"+").replace(/_/g,"/"); while(str.length%4) str+="="; const bin=atob(str); return Uint8Array.from(bin,c=>c.charCodeAt(0));}};
async function encodeShare(obj){
  const bytes=new TextEncoder().encode(JSON.stringify(obj));
  if(typeof CompressionStream!=="undefined"&&typeof Blob!=="undefined"&&Blob.prototype.stream&&typeof Response!=="undefined"){   // feature-detect; otherwise plain base64 ("j" codes work everywhere)
    try{ const cs=new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw")); const out=new Uint8Array(await new Response(cs).arrayBuffer()); return "z"+b64u.enc(out); }catch(e){}
  }
  return "j"+b64u.enc(bytes);
}
/** Friendly errors for share codes/files. */
function ShareError(msg){ const e=new Error(msg); e.friendly=true; return e; }
const SHARE_BAD="That doesn't look like a B52 plan. Paste the whole link or code you were sent (or the .json file), with nothing cut off.";
function validateShare(sh){
  if(!sh||typeof sh!=="object"||Array.isArray(sh)||sh.t!=="b52plan") throw ShareError(SHARE_BAD);
  if(!Array.isArray(sh.days)) throw ShareError(SHARE_BAD);
  if(!sh.days.length) throw ShareError("This plan has no workouts in it, so there's nothing to import. Ask the sender to share it again.");
  if(sh.days.length>7) throw ShareError("This plan has more than 7 workout days, which this app can't use.");
  const okDays=sh.days.filter(d=>d&&typeof d==="object"&&(d.ty==="flex"||(Array.isArray(d.i)&&d.i.some(a=>Array.isArray(a)&&EX[a[0]]))));
  if(okDays.length!==sh.days.length) throw ShareError("Some workouts in this plan are empty or damaged, so it can't be imported. Ask the sender to share it again.");
  return sh;
}
async function decodeShare(code){
  let sh;
  try{ sh=await decodeShareRaw(code); }
  catch(e){ throw e&&e.friendly?e:ShareError(SHARE_BAD); }
  return validateShare(sh);
}
async function decodeShareRaw(code){
  code=String(code||"").trim();
  if(!code) throw ShareError("Paste a plan link or code first.");
  const m=code.match(/(?:^|#)plan=([A-Za-z0-9_\-]+)/); if(m) code=m[1];
  if(code.startsWith("{")) return JSON.parse(code);
  const kind=code[0], body=b64u.dec(code.slice(1));
  if(kind==="z"){
    if(typeof DecompressionStream==="undefined"||typeof Blob==="undefined"||!Blob.prototype.stream) throw ShareError("This browser can't unpack this compressed code (it needs Safari 16.4+ / a current browser). Ask for the plain .json file or a plain code instead.");
    const ds=new Blob([body]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return JSON.parse(await new Response(ds).text());
  }
  if(kind==="j") return JSON.parse(new TextDecoder().decode(body));
  throw new Error("Unrecognized share code.");
}

/* ---------- how-to steps (setup → execution → finish) + safety line ---------- */
function howTo(ex){
  const steps=["Set up: "+ex.setup];
  const t=ex.ld.t;
  if(t==="smith") steps.push("Load plates evenly on both sleeves and fit the spring clips. Set the spotter arms before loading.");
  else if(t==="cable"||t==="cable2") steps.push("Set the pin"+(t==="cable2"?" in both stacks":"")+" fully home. 2:1 ratio: pin 40 ≈ 20 lb at the handle. Check the cable sits in every pulley groove.");
  else if(t==="lm") steps.push("Seat your bar in the 360° landmine sleeve, slide plates onto the free end and add a collar.");
  else if(t==="bar") steps.push("Load your Olympic bar evenly on the J-hooks, clips on both ends.");
  else if(t==="db") steps.push("Pick dumbbells you can control for every rep, and check adjustable dumbbells are locked before lifting.");
  else if(t==="ez") steps.push("Load the EZ curl bar evenly on both sides and fit the spring clips.");
  ex.how.forEach(h=>steps.push(h));
  const fin={dumbbell:"Finish: lower the dumbbells to your thighs (or the floor) under control before standing up or sitting up.",
    "ez-bar":ex.fig.p==="bench"?"Finish: bring the bar down to your chest or thighs under control before sitting up.":"Finish: lower the bar to your thighs, then set it down under control.",
    smith:"Finish: at the top, rotate your wrists to re-hook the bar on the nearest hook and check it has caught before you let go.",
    rack:ex.id==="rack_dip"?"Finish: step down under control. Don't drop from the bars.":"Finish: walk the bar back into both J-hooks, then check both sides are seated before you let go.",
    pullup:"Finish: step down onto the box or floor. Don't drop from a height.",
    landmine:"Finish: lower the bar end to the floor under control.",
    bodyweight:"Finish: return to the start slowly and breathe before the next set."}[ex.st]||"Finish: return the handle slowly until the plates touch down. Never let go while the stack is lifted.";
  steps.push(fin);
  const safe={smith:"Set the spotter arms just below the lowest point the bar reaches in a good rep (for presses, just above your chest when you lie flat). If you miss a rep, lower the bar onto the arms and slide out, so you don't need a spotter. Unload plates only while the bar is hooked, and alternate sides.",
    rack:ex.id==="rack_dip"?"Check the dip-bar pins are fully engaged (rated 1,100 lb). Stop short of shoulder pain. No spotter needed.":"Safety arms 1–2 in below your bottom position, J-hooks seated. Without a spotter, never lift outside the safety arms. Unload alternating sides so the bar can't tip.",
    pullup:"The bar is rated 600 lb (manufacturer). Use a box to get on and off, and don't kip or swing on the machine. No spotter needed.",
    landmine:"Keep the landmine pin seated, clear the arc around you and collar the plates. Lower the bar to the floor; never drop it.",
    bodyweight:"Clear the floor space and wear stable shoes. Land softly on jumps.",
    dumbbell:"Keep dumbbells close when picking them up and setting them down, and lower them to your thighs or the floor at the end of a set instead of dropping them. On a bench, bring them up with your knees. No spotter needed.",
    "ez-bar":"Clip the plates on both ends. When lying down, lift the bar off your thighs to start and bring it back to your thighs before sitting up. Keep wrists neutral on the angled grips."}[ex.st]||"The 2:1 cable moves twice as far as the stack, so keep tension and return slowly. Letting it snap back can yank your shoulder or slam the plates. No spotter needed.";
  return {steps,safety:safe+" Stop if you feel sharp pain."+(ex.safety?" "+ex.safety:"")};
}
function demoUrl(ex){
  const kw=ex.st==="smith"&&!/smith/i.test(ex.n)?" Smith machine":/cable|flex/.test(ex.st)&&!/cable/i.test(ex.n)?" cable":ex.st==="ez-bar"?" EZ bar":"";
  return "https://www.youtube.com/results?search_query="+encodeURIComponent(ex.n.replace(/\(.*?\)/g,"").trim()+kw+" form tutorial");
}

/** Read a File as text (File.text() doesn't exist before Safari 14, so use FileReader). */
function readFileText(f){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(String(r.result)); r.onerror=()=>rej(r.error||new Error("Couldn't read file")); r.readAsText(f); }); }
