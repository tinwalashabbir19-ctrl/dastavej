// IntelliFit training and wellness content
// Gentle, plain-language programmes for beginners and limited mobility.
// Safety first: stop if you feel pain, dizziness, chest pain or unusual breathlessness.
(function () {
  function T(name, detail, seconds, restSec, cue, easier) {
    return { name: name, detail: detail, seconds: seconds, reps: null, sets: null, restSec: restSec, cue: cue, easier: easier };
  }
  function R(name, detail, reps, sets, restSec, cue, easier) {
    return { name: name, detail: detail, seconds: null, reps: reps, sets: sets, restSec: restSec, cue: cue, easier: easier };
  }

  window.IF_PROGRAMS = [
    // ---------- CARDIO ----------
    { id: "morning-walk", title: "Morning Walk", cat: "Cardio", durMin: 45, level: "Beginner", intensity: "Low",
      desc: "A calm morning walk to wake up your body and clear your mind. Walk at a comfortable pace where you can still talk. Stop and rest if you feel pain, dizzy or unusually breathless.",
      steps: [
        T("Warm-up: easy stroll", "Walk very slowly for the first few minutes. Swing your arms gently and breathe through your nose if you can.", 300, 0, "Shoulders down, look ahead, small easy steps.", "Walk indoors or march gently on the spot holding a chair."),
        T("Comfortable walk", "Walk at a steady, comfortable pace. You should be able to speak in full sentences.", 900, 60, "Land softly heel to toe and keep your chest open.", "Slow down or take a seated rest for one minute."),
        T("Slightly brisker walk", "Walk a little faster, still able to talk in short sentences. This should feel warm, not hard.", 600, 60, "Quicker small steps are better than long strides.", "Stay at the comfortable pace from the last step."),
        T("Comfortable walk again", "Return to your easy steady pace and enjoy the surroundings.", 600, 0, "Relax your hands and jaw as you walk.", "Shorten this part and head home early if tired."),
        T("Cool-down: slow stroll and breathing", "Walk slowly, then stop. Breathe in slowly for 4 counts and out for 6 counts, five times.", 300, 0, "Let your breathing settle before you sit down.", "Sit on a bench and do the breathing seated.")
      ] },
    { id: "zone-2-endurance-walk", title: "Zone 2 Endurance Walk", cat: "Cardio", durMin: 40, level: "Beginner", intensity: "Low",
      desc: "Zone 2 simply means a comfortable pace where you can still talk. This steady walk builds stamina gently. Stop if you feel pain, dizzy or unwell.",
      steps: [
        T("Warm-up: easy walk", "Start slower than you think you need. Let your joints warm up gradually.", 300, 0, "Easy breathing, relaxed shoulders.", "March on the spot at home with support nearby."),
        T("Steady comfortable walk", "Settle into a pace where you can still talk comfortably. Keep it even, do not rush.", 900, 60, "If you cannot finish a sentence, slow down a little.", "Take a one minute standing or seated rest halfway."),
        T("Posture check walk", "While walking, roll shoulders, lift chest gently and check you can still talk comfortably.", 300, 0, "Tall posture, relaxed hands.", "Skip the posture check and just walk easily."),
        T("Steady walk, second half", "Continue at the same comfortable pace. Notice your breathing staying calm and steady.", 600, 0, "Keep steps light and rhythm steady.", "Slow down for the last minutes if your legs feel heavy."),
        T("Cool-down: slow walk and breathing", "Slow right down, then stand or sit and breathe in for 4 counts, out for 6 counts.", 300, 0, "Finish feeling better than when you started.", "Do the breathing seated with feet flat on the floor.")
      ] },
    { id: "recovery-flush-walk", title: "Recovery Flush Walk", cat: "Cardio", durMin: 30, level: "Gentle", intensity: "Low",
      desc: "A very easy walk to loosen stiff legs and help you recover after a harder day. Keep it light. Stop if anything hurts.",
      steps: [
        T("Warm-up: gentle stroll", "Walk slowly and roll your shoulders a few times as you go.", 300, 0, "No hurry at all in this walk.", "Walk around your home or garden instead."),
        T("Easy relaxed walk", "Walk at a pace that feels almost too easy. Breathe deeply and relax.", 600, 60, "Soft knees, easy arm swing.", "Sit and rest for a minute whenever you wish."),
        T("Shoulder rolls while walking", "Keep walking slowly and roll shoulders forward, then back, a few times each way.", 300, 0, "Release upper body tension as you walk.", "Stop by a bench and roll shoulders standing or seated."),
        T("Easy walk home", "Continue gently, letting stiff muscles loosen as you move.", 300, 0, "Shake out your hands and relax your neck.", "Shorten the walk and turn back earlier."),
        T("Cool-down: breathing and calf stretch", "Stop by a wall or chair. Breathe slowly, then gently stretch each calf for 30 seconds.", 300, 0, "Hold support so you feel steady.", "Do seated ankle circles instead of the calf stretch.")
      ] },
    { id: "gentle-interval-walk", title: "Gentle Interval Walk", cat: "Cardio", durMin: 30, level: "Intermediate", intensity: "Moderate",
      desc: "Optional moderate walk with short brisker parts and easy recovery between. Only try this if comfortable walks feel easy and you feel well today. Stop at once if you feel pain, dizzy, chest tightness or unusual breathlessness, and return to easy walking.",
      steps: [
        T("Warm-up: easy walk", "Walk easily and gradually build to your comfortable pace.", 360, 0, "Warm up fully before any brisker part.", "Stay with the Morning Walk programme instead."),
        T("Brisker walk", "Walk faster for one minute. Breathing should be deeper, but you can still say a few words.", 60, 0, "Quick small steps, arms swinging a little more.", "Make this only slightly faster than normal."),
        T("Easy recovery walk", "Walk easily until your breathing feels calm again.", 120, 0, "Do not start the next brisk part until you feel ready.", "Take a seated rest instead."),
        T("Brisker and easy rounds", "Repeat one minute brisker and two minutes easy, four more times. Keep every round controlled.", 720, 60, "Stop the brisk parts if form or breathing falls apart.", "Do fewer rounds, or walk comfortably the whole time."),
        T("Cool-down: slow walk and breathing", "Walk slowly, then breathe in for 4 counts and out for 6 counts.", 360, 0, "Finish calm, not exhausted.", "Sit and breathe slowly until settled.")
      ] },
    { id: "indoor-march-move", title: "Indoor March and Move", cat: "Cardio", durMin: 20, level: "Gentle", intensity: "Low",
      desc: "A home cardio session using marching and gentle side steps, with a chair nearby for support. Stop if you feel pain or dizzy.",
      steps: [
        T("Warm-up: seated marching", "Sit tall and march your feet gently, lifting knees only a little.", 180, 30, "Sit tall, hold the chair sides if needed.", "Tap toes only, without lifting knees."),
        T("Standing march with support", "Stand holding a chair or counter and march on the spot at a comfortable pace.", 240, 60, "Stand tall and land softly.", "Stay seated and march from the chair."),
        T("Side steps", "Step to the right, bring feet together, then step left. Hold support if needed.", 240, 60, "Small steps, knees soft.", "Do seated side toe taps."),
        T("March and reach", "March gently and reach one arm forward at a time, as if reaching for a shelf.", 240, 30, "Reach only as far as feels comfortable.", "March without the arm reach, holding support."),
        T("Cool-down: slow march and breathing", "March very slowly, then sit and breathe in for 4 counts, out for 6 counts.", 180, 0, "Let your heart rate settle slowly.", "Sit for the whole cool-down.")
      ] },

    // ---------- STRENGTH ----------
    { id: "push-power-foundation", title: "Push Power Foundation", cat: "Strength", durMin: 45, level: "Beginner", intensity: "Moderate",
      desc: "Build pushing and whole-body strength with light dumbbells. Use a weight you can control easily. Stop if you feel sharp pain, dizziness or joint pain, and rest longer whenever needed.",
      steps: [
        T("Warm-up: march and arm circles", "March on the spot, then make slow arm circles forward and back. Roll your shoulders.", 300, 60, "Warm joints move better and more safely.", "Do seated marching and smaller arm circles."),
        R("Dumbbell bench press", "Lie on a bench or firm bed, dumbbells above your chest, palms facing forward. Lower slowly to chest level, then press up. Keep feet supported.", 10, 3, 90, "Wrists straight, elbows about 45 degrees from your body, slow lowering.", "Seated chest press: sit tall in a chair and press light dumbbells or water bottles forward from your chest."),
        R("Romanian deadlift", "Stand holding dumbbells in front of thighs. Push hips back with a flat back and soft knees until you feel a stretch behind thighs, then stand tall.", 10, 3, 90, "Hips go back, chest proud, weights close to legs.", "Supported hip hinge: hold a chair with one hand, hinge a small amount, or do seated good mornings leaning forward slightly from hips."),
        R("Overhead press", "Sit or stand tall, dumbbells at shoulder height. Press up slowly until arms are nearly straight, then lower with control.", 8, 3, 90, "Tummy gently tight, do not arch your back.", "Seated press with very light weights, or press only to forehead height."),
        R("Chest supported row", "Lie face down on a bench or lean chest on a cushion on a table. Let arms hang, then pull dumbbells toward your ribs and squeeze shoulder blades.", 10, 3, 90, "Pull elbows back, neck relaxed, no shrugging.", "Seated row: sit tall, hinge slightly, pull light weights or a band toward your ribs with support nearby."),
        T("Cool-down: breathing and chest stretch", "Stand or sit tall. Breathe slowly, then gently stretch chest and shoulders by opening arms wide.", 300, 0, "Stretch gently, never force.", "Do slow breathing only, seated.")
      ] },
    { id: "chair-strength", title: "Chair Strength", cat: "Strength", durMin: 25, level: "Gentle", intensity: "Low",
      desc: "Strength from a sturdy chair, ideal for beginners or limited mobility. Use a chair without wheels, against a wall if possible. Stop if you feel pain or dizzy.",
      steps: [
        T("Warm-up: seated march", "Sit tall near the front of the chair and march feet gently, swinging arms a little.", 180, 30, "Feet flat between steps, sit tall.", "Tap toes only."),
        R("Sit to stand", "Feet under knees, lean forward slightly, push through feet to stand, then sit down slowly. Use armrests if needed.", 8, 3, 60, "Knees point the same way as toes, control the sitting down.", "Use armrests for more help, or lift hips only a little off the chair."),
        R("Seated leg extension", "Straighten one knee slowly, hold one second, lower slowly. Alternate legs.", 10, 2, 45, "Move slowly, do not kick.", "Slide heel forward and back on the floor instead."),
        R("Seated press and pull", "Press arms forward, then pull elbows back squeezing shoulder blades. Light bottles optional.", 10, 2, 45, "Shoulders down away from ears.", "Move arms without weights, smaller range."),
        R("Heel raises with support", "Stand holding the chair, rise onto toes slowly, lower slowly. Or do seated heel lifts.", 12, 2, 45, "Rise straight up, hold support firmly.", "Stay seated and lift heels only."),
        T("Cool-down: breathing and shoulder rolls", "Sit tall, breathe in for 4 counts and out for 6, roll shoulders slowly.", 180, 0, "Relax neck and jaw.", "Breathe slowly with eyes closed if comfortable.")
      ] },
    { id: "legs-glutes-foundation", title: "Legs and Glutes Foundation", cat: "Strength", durMin: 30, level: "Beginner", intensity: "Moderate",
      desc: "Strengthen legs and hips for walking, stairs and standing. Hold support whenever needed. Stop if knees or hips hurt sharply.",
      steps: [
        T("Warm-up: march and leg swings", "March gently, then swing each leg a little forward and back holding support.", 240, 30, "Small swings, stand tall.", "Seated marching and toe taps."),
        R("Chair squat", "Stand in front of a chair, push hips back to lightly touch the seat, then stand. Hold support if needed.", 10, 3, 75, "Chest up, knees track over toes.", "Sit fully and stand using armrests."),
        R("Glute bridge", "Lie on back, knees bent, push through heels to lift hips, squeeze glutes, lower slowly. Bed-friendly.", 12, 3, 60, "Ribs down, squeeze at the top for one second.", "Lift hips only a small amount, or do seated glute squeezes."),
        R("Standing hip abduction", "Hold a chair, move one leg out to the side slowly, return. Keep toes pointing forward.", 10, 2, 45, "Stand tall, do not lean away.", "Seated: slide foot out to the side and back."),
        R("Calf raises", "Hold support, rise onto toes, pause, lower slowly.", 12, 3, 45, "Full control up and down.", "Seated heel lifts."),
        T("Cool-down: breathing and thigh stretch", "Hold support and gently stretch front of thigh, or sit and breathe slowly.", 240, 0, "Gentle stretch only.", "Seated breathing only.")
      ] },
    { id: "pull-posture-strength", title: "Pull and Posture Strength", cat: "Strength", durMin: 30, level: "Beginner", intensity: "Low",
      desc: "Strengthen back and shoulders to support good posture. Light weights or bands only. Stop if you feel pain or pinching in shoulders.",
      steps: [
        T("Warm-up: shoulder rolls and arm sweeps", "Roll shoulders, then sweep arms out and in slowly like opening curtains.", 180, 30, "Easy, pain-free range.", "Seated with smaller movements."),
        R("Seated row", "Sit tall, hold light weights, hinge slightly from hips, pull elbows back and squeeze shoulder blades.", 10, 3, 60, "Chest open, neck long.", "No weights, just practise the pulling motion."),
        R("Wall push-up", "Hands on wall at chest height, bend elbows to lean in, push back. Step feet back only a little.", 10, 3, 60, "Body in one straight line, slow.", "Stand closer to the wall."),
        R("Shoulder blade squeeze", "Sit or stand tall, squeeze shoulder blades together for 3 seconds, release.", 12, 2, 30, "Imagine holding a pencil between shoulder blades.", "Smaller squeeze, seated with back support."),
        R("Bicep curls", "Elbows by sides, curl light weights up slowly, lower slowly.", 10, 2, 45, "Elbows stay still, wrists straight.", "Seated curls with water bottles or no weight."),
        T("Cool-down: chest opener and breathing", "Open arms wide gently, breathe in for 4 counts and out for 6.", 180, 0, "Feel chest open and shoulders relax.", "Hands on thighs, slow breathing.")
      ] },
    { id: "full-body-dumbbell-basics", title: "Full Body Dumbbell Basics", cat: "Strength", durMin: 35, level: "Beginner", intensity: "Moderate",
      desc: "A simple full-body session with light dumbbells and seated options for every move. Choose easy weights. Stop if you feel pain or dizzy.",
      steps: [
        T("Warm-up: march and joint circles", "March, circle wrists, elbows and shoulders gently.", 240, 30, "Warm every joint you will use.", "Seated march and circles."),
        R("Goblet squat to chair", "Hold one light dumbbell at chest, squat back to touch a chair, stand tall.", 10, 3, 75, "Heels down, chest up.", "No weight, sit and stand using armrests."),
        R("Seated overhead press", "Sit tall, press light dumbbells from shoulders upward, lower slowly.", 8, 3, 60, "Tummy tight, do not arch.", "Press one arm at a time with lighter weight."),
        R("Supported one-arm row", "One hand on chair, other hand pulls dumbbell to ribs. Switch sides.", 10, 2, 60, "Back flat, pull elbow back.", "Seated row with both arms, very light."),
        R("Standing march with weights down", "Hold light weights by sides and march slowly, standing tall. Support nearby.", 20, 2, 60, "Slow steps, grip firm but not strained.", "Seated marching without weights."),
        T("Cool-down: breathing and gentle stretch", "Breathe slowly and stretch arms overhead, then across chest gently.", 240, 0, "Relax fully between stretches.", "Seated slow breathing only.")
      ] },

    // ---------- TAI CHI ----------
    { id: "yang-24-forms", title: "Yang Style 24 Forms", cat: "Tai Chi", durMin: 25, level: "Beginner", intensity: "Low",
      desc: "A flowing introduction to the Yang style 24 forms, done slowly with support nearby. Move within a comfortable range. Stop if you feel dizzy or unsteady.",
      steps: [
        T("Warm-up: standing breathing", "Stand with feet shoulder width, knees soft, breathe slowly and let shoulders drop.", 180, 0, "Imagine roots through your feet.", "Sit tall and breathe, feet flat."),
        T("Opening and parting the mane", "Raise arms slowly, then step and part hands like parting a horse mane, shifting weight gently side to side.", 360, 30, "Weight shifts slowly, knees stay soft.", "Do the arm movements seated, feet tapping side to side."),
        T("White crane and brush knee", "Lift hands like a crane spreading wings, then brush one hand past knee while other pushes forward. Alternate sides.", 360, 30, "Turn from the waist, keep steps small.", "Seated arm movements without stepping."),
        T("Wave hands like clouds", "Step sideways slowly while hands float across body like clouds drifting.", 300, 30, "Hands soft, gaze follows hands gently.", "Seated cloud hands, turning trunk slightly."),
        T("Closing forms", "Bring feet together, lower hands slowly down front of body, breathe out.", 180, 0, "Finish still and calm.", "Seated closing with hands resting on thighs."),
        T("Cool-down: breathing and stillness", "Stand or sit quietly, breathe in for 4 counts and out for 6 counts.", 120, 0, "Notice calm in body and mind.", "Sit with eyes closed if comfortable.")
      ] },
    { id: "eight-brocades-qigong", title: "8 Brocades Qigong", cat: "Tai Chi", durMin: 18, level: "Gentle", intensity: "Low",
      desc: "Eight gentle qigong movements to loosen the body and calm breathing. All can be done seated. Stop if you feel dizzy.",
      steps: [
        T("Warm-up: breathing and shoulder rolls", "Breathe slowly, roll shoulders, shake hands out gently.", 120, 0, "Relax face and jaw.", "Seated breathing only."),
        R("Holding up the sky", "Interlace fingers, press palms up overhead, stretch tall, lower slowly.", 6, 1, 20, "Stretch up, heels stay down.", "Reach one arm up at a time, seated."),
        R("Drawing the bow", "Step wide or sit, draw arms apart like pulling a bowstring, alternate sides.", 6, 1, 20, "Chest open, gaze toward front hand.", "Seated bow drawing with smaller reach."),
        R("Separating heaven and earth", "One hand presses up, other presses down, alternate sides slowly.", 6, 1, 20, "Lengthen both sides of waist.", "Seated, reach only to shoulder height."),
        R("Wise owl looks back and sway", "Turn head gently to look over each shoulder, then sway hips side to side holding support.", 6, 1, 20, "Turn only as far as comfortable.", "Seated head turns, no hip sway."),
        T("Cool-down: hands on belly breathing", "Place hands on belly, breathe in for 4 counts and out for 6, feel belly rise and fall.", 180, 0, "Slow, quiet breathing.", "Hands on thighs if belly touch is uncomfortable.")
      ] },
    { id: "chen-silk-reeling", title: "Chen Style Silk Reeling", cat: "Tai Chi", durMin: 20, level: "Beginner", intensity: "Low",
      desc: "Slow circular arm and waist movements from Chen style tai chi, like reeling silk thread without breaking it. Keep support nearby and stop if dizzy.",
      steps: [
        T("Warm-up: waist turns", "Stand or sit, turn waist gently left and right, arms swinging loosely.", 180, 0, "Hips stay facing forward as much as comfortable.", "Seated waist turns, hands on thighs."),
        T("Single-hand silk reeling right", "Draw slow circles with right hand while waist turns, weight shifting gently.", 300, 30, "Movement comes from waist, hand follows.", "Seated circles, smaller and slower."),
        T("Single-hand silk reeling left", "Repeat slow circles with left hand, breathing evenly.", 300, 30, "Keep shoulders down and elbows soft.", "Seated left-hand circles."),
        T("Double-hand silk reeling", "Both hands draw circles together, opening and closing like holding a ball.", 300, 30, "Smooth and continuous, no jerking.", "Seated double-hand circles."),
        T("Cool-down: standing breathing", "Feet together or seated, hands lower slowly, breathe in for 4 and out for 6.", 120, 0, "End still and relaxed.", "Seated stillness and breathing.")
      ] },
    { id: "evening-wind-down-flow", title: "Evening Wind-Down Flow", cat: "Tai Chi", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Slow flowing movements to release the day and prepare for rest. Dim lights if you can. Stop if you feel dizzy and sit down.",
      steps: [
        T("Warm-up: slow breathing", "Stand or sit, breathe in through nose, out slowly through mouth, shoulders dropping.", 120, 0, "Longer out-breath helps you settle.", "Seated breathing with back support."),
        T("Flowing arm waves", "Raise arms as you breathe in, lower them as you breathe out, like gentle waves.", 240, 0, "Move with breath, not against it.", "Seated arm waves, smaller range."),
        T("Gentle waist turns", "Turn waist slowly side to side, arms floating across body.", 240, 0, "Knees soft, steps small or none.", "Seated turns."),
        T("Cloud hands slow", "Hands drift across body like slow clouds, weight shifting gently.", 180, 0, "Imagine moving through warm water.", "Seated cloud hands."),
        T("Cool-down: stillness and gratitude breathing", "Hands rest on belly or thighs. Breathe slowly and think of one good thing from today.", 120, 0, "Let the day end here.", "Lie down and breathe slowly.")
      ] },

    // ---------- MOBILITY ----------
    { id: "spine-hip-decompression", title: "Spine & Hip Decompression", cat: "Mobility", durMin: 20, level: "Gentle", intensity: "Low",
      desc: "Gentle movements to ease stiffness in spine and hips, mostly lying or seated. Move only in a pain-free range and stop if pain increases.",
      steps: [
        T("Warm-up: breathing lying or seated", "Lie on back or sit tall, breathe slowly, let back relax into support.", 120, 0, "No effort, just breathing.", "Seated breathing if lying is difficult."),
        R("Pelvic tilts", "Lie with knees bent, gently flatten lower back into bed, then release to natural curve.", 10, 2, 30, "Small movement, breathe out as you flatten.", "Seated pelvic tilts on chair."),
        R("Knee rocks", "Knees bent, let both knees rock slowly side to side like windshield wipers.", 10, 2, 30, "Shoulders stay down, range is small.", "Seated knee sways side to side."),
        R("Cat and cow seated", "Sit tall, round back gently, then arch slightly and lift chest, moving with breath.", 8, 2, 30, "Slow, pain-free range only.", "Smaller movement, hands on thighs."),
        R("Figure four hip stretch", "Lie or sit, ankle on opposite knee, gently draw leg toward you until stretch in hip.", 1, 2, 20, "Hold 30 seconds each side, breathe.", "Seated ankle on knee, lean forward slightly only."),
        T("Cool-down: breathing with knees supported", "Rest with pillow under knees or feet flat seated, breathe in for 4, out for 6.", 180, 0, "Let spine feel heavy and relaxed.", "Seated breathing with back support.")
      ] },
    { id: "full-body-joint-maintenance", title: "Full Body Joint Maintenance", cat: "Mobility", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Move every major joint gently through its comfortable range. Ideal daily maintenance, seated or standing with support. Stop if a joint hurts sharply.",
      steps: [
        T("Warm-up: breathing and neck nods", "Breathe slowly, nod head gently yes and no in small range.", 120, 0, "Never force neck movement.", "Seated, smaller nods."),
        R("Shoulder and elbow circles", "Circle shoulders, then bend and straighten elbows, then circle wrists.", 8, 1, 20, "Slow circles, both directions.", "One arm at a time, seated."),
        R("Hip circles and knee bends", "Hold support, circle hips gently, then bend knees a little and straighten.", 8, 1, 20, "Hold chair firmly for balance.", "Seated hip shifts and knee extensions."),
        R("Ankle circles and toe taps", "Circle ankles both ways, then tap toes and heels alternately.", 10, 1, 20, "Full comfortable range.", "Seated ankle movements."),
        R("Spine turns", "Sit or stand tall, turn trunk gently each side, hands on thighs or hips.", 8, 1, 20, "Turn from waist, breathe out as you turn.", "Smaller seated turns."),
        T("Cool-down: breathing and shake out", "Shake hands and feet gently, then breathe slowly seated or standing.", 120, 0, "Finish loose and relaxed.", "Seated breathing only.")
      ] },
    { id: "thoracic-scapular-freedom", title: "Thoracic Spine & Scapular Freedom", cat: "Mobility", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Free up upper back and shoulder blades, helpful after sitting or phone use. Seated friendly. Stop if you feel pinching pain.",
      steps: [
        T("Warm-up: shoulder rolls", "Roll shoulders forward and back slowly, breathe deeply.", 120, 0, "Big slow rolls, neck relaxed.", "Seated smaller rolls."),
        R("Seated thoracic rotations", "Sit tall, arms crossed on chest, turn upper body each side slowly.", 8, 2, 30, "Hips stay facing forward.", "Hands on thighs, smaller turn."),
        R("Shoulder blade squeezes and spreads", "Squeeze blades together, then round back and spread blades apart.", 10, 2, 30, "Move blades, not just arms.", "Smaller range seated."),
        R("Wall angels", "Back against wall or seated, slide arms up and down slowly like snow angels.", 8, 2, 30, "Only go as high as comfortable.", "Seated arm slides on thighs to shoulder height."),
        R("Open book stretch", "Sit tall, reach one arm across then open it wide turning chest, alternate sides.", 6, 1, 20, "Follow hand with eyes gently.", "Smaller opening, seated with support."),
        T("Cool-down: chest opener breathing", "Open arms wide, breathe in, bring hands together breathing out, repeat slowly.", 120, 0, "Feel chest open, shoulders drop.", "Hands on thighs, slow breathing.")
      ] },
    { id: "hip-psoas-release", title: "Hip & Psoas Release", cat: "Mobility", durMin: 20, level: "Gentle", intensity: "Low",
      desc: "Gentle hip flexor and hip mobility for people who sit a lot. Use support and move in pain-free range. Stop if hip or back pain increases.",
      steps: [
        T("Warm-up: marching in place", "March gently holding support, lifting knees only a little.", 180, 30, "Stand tall, easy pace.", "Seated marching."),
        R("Standing hip flexor stretch", "Hold chair, step one foot back, tuck tailbone slightly, feel stretch front of hip. Hold 30 seconds each side.", 1, 2, 20, "Glute squeeze on back leg deepens stretch gently.", "Seated: slide one foot back, sit tall, gentle stretch."),
        R("Glute bridge", "Lie on back or bed, knees bent, lift hips and squeeze glutes, lower slowly.", 10, 2, 45, "Push through heels, ribs down.", "Seated glute squeezes, hold 3 seconds."),
        R("Seated hip rotations", "Sit tall, lift one knee a little and circle it slowly, switch sides.", 6, 1, 20, "Small circles, trunk still.", "Slide foot in small circles on floor."),
        R("Figure four stretch", "Ankle on opposite knee seated or lying, gentle stretch in outer hip, 30 seconds each side.", 1, 2, 20, "Breathe into stretch, never force.", "Ankle on shin lower down."),
        T("Cool-down: breathing lying or seated", "Breathe in for 4, out for 6, let hips relax completely.", 180, 0, "Notice hips feeling looser.", "Seated breathing with feet flat.")
      ] },
    { id: "full-body-controlled-rotations", title: "Full Body Controlled Rotations", cat: "Mobility", durMin: 15, level: "Beginner", intensity: "Low",
      desc: "Slow controlled circles for shoulders, hips, spine and ankles to keep joints healthy. Support nearby. Stop if any joint hurts sharply.",
      steps: [
        T("Warm-up: breathing and gentle shake", "Breathe slowly, shake arms and legs gently to loosen up.", 120, 0, "Relax before you begin.", "Seated shake and breathing."),
        R("Shoulder controlled circles", "Make the biggest slow shoulder circles you can control, both directions.", 5, 1, 20, "Slow is better, trunk stays still.", "Seated smaller circles, one arm at a time."),
        R("Hip controlled circles", "Hold support, lift knee and draw slow circle with knee, switch sides.", 5, 1, 20, "Hold chair firmly, small circle is fine.", "Seated foot circles on floor."),
        R("Spine controlled rotations", "Sit tall, round, turn, arch and turn other way in slow circle, reverse direction.", 5, 1, 20, "Move segment by segment, pain-free.", "Smaller seated circles."),
        R("Ankle controlled circles", "Circle each ankle slowly in biggest comfortable range, both directions.", 5, 1, 20, "Toes draw the circle.", "Seated ankle circles."),
        T("Cool-down: breathing and stillness", "Sit or stand quietly, breathe slowly, notice joints feeling freer.", 120, 0, "Finish calm.", "Seated breathing.")
      ] },
    { id: "bed-mobility-morning", title: "Bed Mobility Morning", cat: "Mobility", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Wake up joints and circulation before getting out of bed. Perfect for stiff mornings or limited mobility. Stop if you feel pain or dizzy, and sit up slowly afterwards.",
      steps: [
        T("Warm-up: breathing in bed", "Lie comfortably, breathe in for 4 counts and out for 6, wiggle fingers and toes.", 120, 0, "Start the day gently.", "Breathe naturally if counting feels hard."),
        R("Ankle pumps and circles", "Point toes away, pull them back, then circle ankles both ways.", 12, 1, 15, "Full comfortable range.", "Smaller pumps."),
        R("Heel slides", "Slide one heel toward you bending knee, slide back out. Alternate legs.", 10, 1, 15, "Slow slide, heel stays on bed.", "Bend knee only a little."),
        R("Glute squeezes and pelvic tilts", "Squeeze glutes 3 seconds, release, then gently flatten lower back into bed.", 10, 1, 15, "Breathe out as you squeeze.", "Smaller squeeze."),
        R("Arm reaches overhead", "Reach one arm overhead, then other, like slow swimming, stretching sides.", 10, 1, 15, "Reach long, breathe deeply.", "Reach only to shoulder height."),
        T("Cool-down: sit up slowly and breathe", "Roll to side, push up to sitting slowly, dangle legs, breathe before standing.", 180, 0, "Never rush standing up in the morning.", "Stay seated longer if dizzy, call for help if needed.")
      ] },

    // ---------- BALANCE ----------
    { id: "ankle-knee-stability", title: "Ankle & Knee Stability", cat: "Balance", durMin: 12, level: "Gentle", intensity: "Low",
      desc: "Strengthen ankles and knees for steadier walking. Always hold a chair or counter. Stop if you feel pain or unsteady, and sit down.",
      steps: [
        T("Warm-up: ankle pumps seated", "Sit and pump ankles, point and flex, then circle ankles.", 120, 15, "Warm ankles first.", "Smaller movements."),
        R("Heel and toe raises", "Hold support, rise onto toes, lower, then lift toes keeping heels down.", 10, 2, 30, "Slow and controlled, hold firmly.", "Seated heel and toe lifts."),
        R("Mini knee bends", "Hold chair, bend knees a little like starting to sit, straighten slowly.", 10, 2, 30, "Knees over toes, chest up.", "Seated knee extensions."),
        R("Side leg lifts", "Hold support, move leg out to side slowly, return. Switch sides.", 8, 2, 30, "Toes forward, stand tall.", "Seated foot slides out to side."),
        R("Weight shifts", "Hold support, shift weight slowly left and right, then forward and back.", 10, 1, 20, "Feet stay flat, movement is small.", "Seated weight shifts."),
        T("Cool-down: breathing holding support", "Stand holding support or sit, breathe in for 4 and out for 6.", 120, 0, "Finish steady and calm.", "Seated breathing.")
      ] },
    { id: "balance-with-support", title: "Balance with Support", cat: "Balance", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Balance practice always holding a sturdy chair or counter. Keep support within reach at all times. Stop and sit if dizzy or unsteady.",
      steps: [
        T("Warm-up: marching holding chair", "Hold chair back, march gently on spot.", 120, 15, "Firm grip, stand tall.", "Seated marching."),
        R("Weight shifts side to side", "Hold support, shift weight to one foot, then other, slowly.", 12, 1, 20, "Hips move, shoulders stay level.", "Seated shifts."),
        R("Heel raises holding support", "Rise onto toes holding chair, pause, lower slowly.", 10, 2, 30, "Straight up, no leaning.", "Seated heel lifts."),
        R("One leg stand with support", "Hold chair with both hands, lift one foot a little, hold 10 seconds, switch. Reduce hand pressure only if steady.", 4, 1, 20, "Look at a fixed point ahead.", "Keep toe lightly on floor like a kickstand."),
        R("Heel to toe stand with support", "Place one foot in front of other heel to toe, hold support, hold 15 seconds, switch.", 4, 1, 20, "Hold firmly, breathe normally.", "Feet slightly apart in staggered stance."),
        T("Cool-down: seated breathing", "Sit down, breathe slowly, shake legs gently.", 120, 0, "Sit before you feel tired.", "Breathing only.")
      ] },
    { id: "standing-balance-basics", title: "Standing Balance Basics", cat: "Balance", durMin: 15, level: "Beginner", intensity: "Low",
      desc: "Build standing balance step by step, support nearby even if you do not hold it. Stop if dizzy or unsteady.",
      steps: [
        T("Warm-up: weight shifts", "Feet hip width, shift weight gently in all directions, support nearby.", 120, 15, "Small movements first.", "Hold support throughout."),
        R("Feet together stand", "Bring feet together, stand tall 20 seconds, arms by sides or holding support.", 3, 1, 20, "Look ahead, breathe.", "Feet slightly apart, hold support."),
        R("Tandem stand", "Heel to toe stance, hold 15 seconds each side, support nearby.", 4, 1, 20, "Arms out for balance if needed.", "Staggered stance with gap between feet."),
        R("One leg stand", "Lift one foot, hold 10 to 20 seconds, switch. Fingertip on support if needed.", 4, 1, 20, "Stand tall through standing leg.", "Toe tap down whenever needed."),
        R("Head turns while standing", "Feet together, turn head slowly left and right, support nearby.", 8, 1, 20, "Slow turns, stop if dizzy.", "Seated head turns."),
        T("Cool-down: breathing and shake out", "Shake legs, breathe slowly, sit if needed.", 120, 0, "Finish relaxed.", "Seated breathing.")
      ] },
    { id: "heel-toe-weight-shift", title: "Heel-Toe and Weight Shift", cat: "Balance", durMin: 15, level: "Beginner", intensity: "Low",
      desc: "Practise heel-toe walking along a counter or hallway wall for support. Stop if unsteady and hold support.",
      steps: [
        T("Warm-up: march holding counter", "March gently holding counter or chair.", 120, 15, "Warm legs and ankles.", "Seated marching."),
        R("Heel-toe steps forward", "Walk slowly heel to toe along counter, fingertip support, turn carefully.", 20, 2, 30, "Look ahead, not only at feet.", "Normal small steps holding support."),
        R("Side steps along counter", "Step sideways along counter, bring feet together each step, return other way.", 16, 2, 30, "Knees soft, hold support.", "Seated side toe taps."),
        R("Backward steps with support", "Hold counter side-on, take small steps backward, then forward. Very slow.", 12, 1, 20, "Check space behind you first.", "Weight shifts forward and back holding support."),
        R("Reach and balance", "Hold support with one hand, reach other hand forward and side, return tall.", 8, 1, 20, "Reach only where steady.", "Seated reaches."),
        T("Cool-down: seated breathing", "Sit, breathe slowly, ankle circles.", 120, 0, "Rest legs fully.", "Breathing only.")
      ] },
    { id: "chair-balance-reach", title: "Chair Balance and Reach", cat: "Balance", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Seated balance and reaching for limited mobility, building trunk control safely from a sturdy chair. Stop if dizzy or in pain.",
      steps: [
        T("Warm-up: seated breathing and march", "Sit tall, breathe slowly, march feet gently.", 120, 15, "Feet flat, sit near front of chair.", "Toe taps only."),
        R("Seated weight shifts", "Shift weight to one hip, then other, hands on thighs or chair.", 12, 1, 15, "Move slowly, stay tall.", "Smaller shifts holding chair."),
        R("Forward reach", "Reach both hands forward toward knees or beyond, return tall using trunk muscles.", 10, 2, 30, "Hinge from hips, back flat.", "Reach only to knees."),
        R("Side reach", "Reach one hand down toward floor side, return, alternate sides.", 10, 1, 20, "Other hand holds chair for safety.", "Reach to thigh only."),
        R("Seated marching with arm reach", "March feet and reach opposite arm forward alternately.", 16, 1, 20, "Sit tall, breathe evenly.", "March without arm reach."),
        T("Cool-down: breathing with back support", "Lean back, breathe in for 4 and out for 6, relax shoulders.", 120, 0, "Full relaxation.", "Natural breathing.")
      ] },

    // ---------- POSTURE ----------
    { id: "posture-reset-daily", title: "Posture Reset Daily", cat: "Posture", durMin: 12, level: "Gentle", intensity: "Low",
      desc: "A daily reset for rounded shoulders and forward head from sitting and screens. Seated or standing. Stop if neck or shoulder pain increases.",
      steps: [
        T("Warm-up: breathing tall", "Sit or stand tall, imagine string pulling top of head up, breathe deeply.", 90, 10, "Tall, not stiff.", "Seated with back support."),
        R("Chin tucks", "Draw chin straight back like making double chin, hold 3 seconds, release.", 10, 2, 20, "Eyes stay level, small movement.", "Smaller tuck seated."),
        R("Shoulder blade squeezes", "Squeeze blades together and down, hold 3 seconds.", 12, 2, 20, "Shoulders away from ears.", "Smaller squeeze."),
        R("Chest opener stretch", "Clasp hands behind back or open arms wide, gently stretch chest 20 seconds.", 2, 1, 15, "Gentle stretch, breathe.", "Hands on thighs, open chest by squeezing blades."),
        R("Wall posture hold", "Stand back to wall, head, shoulders and hips touching if comfortable, breathe 30 seconds.", 2, 1, 15, "Do not force head to wall.", "Seated tall posture hold."),
        T("Cool-down: breathing and relax", "Shake shoulders, breathe slowly, notice taller posture.", 90, 0, "Carry this posture into your day.", "Seated breathing.")
      ] },
    { id: "neck-shoulder-upper-back", title: "Neck, Shoulder and Upper Back Care", cat: "Posture", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Ease tension in neck, shoulders and upper back gently. Never force neck stretches. Stop if pain, numbness or dizziness occurs.",
      steps: [
        T("Warm-up: shoulder rolls", "Roll shoulders slowly both ways, breathe deeply.", 120, 10, "Slow and relaxed.", "Seated smaller rolls."),
        R("Neck side stretch", "Tilt ear toward shoulder gently, hold 20 seconds each side, hand can rest on head lightly.", 2, 1, 15, "Stretch, never pull hard.", "Smaller tilt, no hand pressure."),
        R("Upper trapezius and levator stretch", "Turn head slightly and look down toward armpit gently, hold 20 seconds each side.", 2, 1, 15, "Very gentle range.", "Look down only, no turn."),
        R("Shoulder blade squeezes", "Squeeze and hold 3 seconds, release fully.", 12, 2, 20, "Down and together.", "Smaller squeeze."),
        R("Seated cat cow", "Round upper back, then lift chest, moving with breath.", 8, 1, 15, "Slow spinal wave.", "Smaller movement."),
        T("Cool-down: breathing, hands on thighs", "Breathe slowly, let shoulders melt down.", 120, 0, "Relax jaw and face.", "Natural breathing.")
      ] },
    { id: "wall-posture-alignment", title: "Wall Posture and Alignment", cat: "Posture", durMin: 15, level: "Beginner", intensity: "Low",
      desc: "Use a wall as feedback for alignment, balance support always there. Stop if dizzy or in pain.",
      steps: [
        T("Warm-up: march near wall", "March gently with wall beside you for support.", 120, 15, "Stand tall.", "Seated marching."),
        R("Wall stand alignment", "Back to wall, feet slightly away, gently align head, shoulders, hips, breathe 30 seconds.", 3, 1, 20, "Natural curves remain, do not flatten hard.", "Seated tall against chair back."),
        R("Wall angels", "Arms against wall, slide up and down slowly within comfort.", 8, 2, 30, "Ribs down, slow slide.", "Seated arm slides."),
        R("Wall push-ups", "Hands on wall, lean in bending elbows, push back tall.", 10, 2, 45, "Body straight, core gentle tight.", "Stand closer to wall."),
        R("Heel raises at wall", "Fingertips on wall, rise onto toes, lower slowly.", 12, 2, 30, "Straight up and down.", "Seated heel lifts."),
        T("Cool-down: breathing away from wall", "Step away, stand tall on own, breathe slowly, notice alignment.", 120, 0, "Tall and relaxed.", "Seated breathing.")
      ] },
    { id: "desk-posture-break", title: "Desk Posture Break", cat: "Posture", durMin: 10, level: "Gentle", intensity: "Low",
      desc: "A short break from desk, phone or bedside sitting to reset posture and circulation. All seated options included.",
      steps: [
        T("Warm-up: seated breathing and look far", "Breathe deeply, look at farthest point in room to rest eyes 20 seconds.", 90, 10, "Blink and relax eyes.", "Close eyes and breathe."),
        R("Seated spine twist", "Turn trunk each side, hand on opposite knee, hold 15 seconds.", 4, 1, 10, "Sit tall as you turn.", "Smaller turn."),
        R("Wrist and finger stretches", "Stretch wrists gently each way, spread fingers wide, make fists.", 8, 1, 10, "Gentle, no forcing.", "Finger spreads only."),
        R("Seated leg extensions and ankle pumps", "Straighten knees alternately, pump ankles, boost circulation.", 12, 1, 15, "Slow controlled kicks.", "Toe taps and ankle pumps."),
        R("Chest opener and chin tucks", "Open chest wide, then do gentle chin tucks.", 8, 1, 10, "Tall posture, shoulders down.", "Smaller movements."),
        T("Cool-down: stand or sit tall breathing", "Stand if able, shake out, breathe slowly before returning to work.", 90, 0, "Reset complete.", "Seated tall breathing.")
      ] },

    // ---------- CORE ----------
    { id: "seated-core", title: "Seated Core", cat: "Core", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Core strength from a sturdy chair, no floor work needed. Breathe normally throughout. Stop if back pain increases.",
      steps: [
        T("Warm-up: seated breathing, tummy brace", "Sit tall, breathe in, as you breathe out gently tighten tummy like bracing for cough.", 120, 15, "Gentle brace, still breathe.", "Natural breathing, sit tall."),
        R("Seated knee lifts", "Lift one knee a little, lower slowly, alternate. Hold chair sides.", 12, 2, 30, "Trunk stays tall, do not lean back.", "Slide heel forward and back."),
        R("Seated trunk rotations", "Arms crossed, rotate trunk slowly side to side.", 12, 2, 30, "Hips stay still, ribs turn.", "Hands on thighs, smaller turn."),
        R("Seated side bends", "Reach one hand down side, return tall, alternate.", 10, 1, 20, "Lengthen opposite side.", "Smaller bend holding chair."),
        R("Seated leg extension hold", "Straighten one leg, hold 5 seconds, switch. Brace tummy.", 8, 1, 20, "Tall posture throughout.", "Heel slide hold."),
        T("Cool-down: breathing with back support", "Lean back, breathe in for 4, out for 6, relax tummy.", 120, 0, "Full release.", "Natural breathing.")
      ] },
    { id: "gentle-core-foundation", title: "Gentle Core Foundation", cat: "Core", durMin: 20, level: "Beginner", intensity: "Low",
      desc: "Foundational core work lying on bed or mat, gentle on back and neck. Stop if back pain increases and rest.",
      steps: [
        T("Warm-up: breathing and pelvic tilts", "Lie knees bent, breathe, gently flatten and release lower back.", 180, 15, "Small, controlled tilts.", "Seated pelvic tilts."),
        R("Dead bug arms only", "Arms up, lower one arm overhead slowly while back stays pressed down, alternate.", 10, 2, 30, "Breathe out as arm lowers.", "Lower arm only halfway."),
        R("Heel taps", "Knees bent, tap one heel out and back, alternate, pelvis still.", 12, 2, 30, "Slow taps, tummy braced gently.", "Heel slides instead."),
        R("Glute bridge", "Lift hips, squeeze glutes, lower slowly.", 12, 2, 45, "Ribs down, push through heels.", "Small lift or glute squeezes."),
        R("Bird dog seated or kneeling", "Seated: reach opposite arm and leg out. Or on hands and knees if comfortable.", 8, 1, 20, "Hips level, reach long.", "Seated arm reach only."),
        T("Cool-down: knees to chest breathing", "Hug knees gently or feet flat, breathe slowly, relax back.", 180, 0, "Gentle release.", "Feet flat breathing.")
      ] },
    { id: "bed-core-activation", title: "Bed Core Activation", cat: "Core", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Activate core muscles in bed, ideal for limited mobility or morning routine. Stop if pain increases.",
      steps: [
        T("Warm-up: breathing in bed", "Hands on belly, breathe in nose, out mouth, feel belly move.", 120, 10, "Slow deep breaths.", "Natural breathing."),
        R("Tummy brace holds", "Breathe out and gently tighten tummy, hold 5 seconds breathing normally, release.", 10, 1, 15, "Gentle brace, not maximum.", "Shorter 3 second holds."),
        R("Heel slides with brace", "Brace tummy, slide heel out and back slowly, alternate.", 10, 2, 30, "Pelvis stays still.", "Smaller slide."),
        R("Glute squeezes", "Squeeze glutes 3 seconds, release.", 12, 1, 15, "Breathe out as you squeeze.", "Smaller squeeze."),
        R("Arm reaches with brace", "Brace tummy, reach arms overhead alternately.", 10, 1, 15, "Back stays relaxed on bed.", "Reach to shoulder height."),
        T("Cool-down: breathing and relax", "Let tummy fully relax, breathe slowly, wiggle toes.", 120, 0, "Finish relaxed.", "Natural breathing.")
      ] },
    { id: "standing-core-stability", title: "Standing Core and Stability", cat: "Core", durMin: 15, level: "Beginner", intensity: "Low",
      desc: "Standing core work with chair support nearby for balance. Stop if dizzy, unsteady or in pain.",
      steps: [
        T("Warm-up: march holding support", "March gently, brace tummy lightly.", 120, 15, "Tall posture.", "Seated marching."),
        R("Standing knee lifts", "Hold support, lift knee toward chest a little, alternate slowly.", 12, 2, 30, "Trunk tall, no leaning back.", "Seated knee lifts."),
        R("Standing side bends", "Hand slides down thigh, bend side gently, return, alternate.", 10, 1, 20, "Hips still, lengthen side.", "Seated side bends."),
        R("Standing rotations", "Arms crossed, rotate trunk side to side, hips forward.", 12, 1, 20, "Controlled turn.", "Seated rotations."),
        R("Suitcase hold march", "Hold light bottle in one hand by side, march slowly tall, switch hands.", 20, 1, 20, "Do not lean away from weight.", "March holding support, no weight."),
        T("Cool-down: breathing holding support", "Breathe slowly, relax tummy and shoulders.", 120, 0, "Finish steady.", "Seated breathing.")
      ] },

    // ---------- FLEXIBILITY ----------
    { id: "gentle-full-body-stretch", title: "Gentle Full Body Stretch", cat: "Flexibility", durMin: 20, level: "Gentle", intensity: "Low",
      desc: "Stretch major muscles gently, seated, standing with support, or lying options. Stretch to mild tension only, never pain.",
      steps: [
        T("Warm-up: march or seated march", "Warm muscles before stretching with gentle marching.", 180, 15, "Warm muscles stretch safer.", "Seated toe taps."),
        T("Neck and shoulder stretch", "Tilt ear to shoulder 30 seconds each side, then stretch arm across chest 30 seconds each.", 150, 15, "Gentle pull only.", "Smaller tilt seated."),
        T("Chest and upper back stretch", "Open chest wide 30 seconds, then round back reaching forward 30 seconds, repeat.", 150, 15, "Breathe into stretch.", "Seated versions."),
        T("Hip and thigh stretch", "Figure four hip stretch 45 seconds each side, seated or lying.", 120, 15, "Mild stretch in hip.", "Ankle lower on shin."),
        T("Calf and hamstring stretch", "Heel forward seated, lean from hips for hamstring, then calf stretch at wall or seated towel pull, 45 seconds each side.", 240, 15, "Flat back leaning, not rounding hard.", "Smaller lean seated."),
        T("Cool-down: breathing and relax", "Sit or lie, breathe slowly, notice body feeling looser.", 180, 0, "Full relaxation.", "Natural breathing.")
      ] },
    { id: "hips-legs-back-stretch", title: "Hips, Legs and Back Stretch", cat: "Flexibility", durMin: 20, level: "Gentle", intensity: "Low",
      desc: "Focused stretch for hips, legs and lower back, bed and chair friendly. Stop if pain increases, stretch gently only.",
      steps: [
        T("Warm-up: heel slides and breathing", "Lie or sit, slide heels, breathe deeply.", 120, 10, "Warm hips gently.", "Seated ankle pumps."),
        T("Knee to chest stretch", "Hug one knee gently toward chest 45 seconds each side, lying or seated.", 120, 15, "Other foot flat or leg long comfortable.", "Seated knee lift hold with hands under thigh."),
        T("Figure four stretch", "Ankle on knee, gentle hip stretch 45 seconds each side.", 120, 15, "Breathe and relax into it.", "Ankle on shin."),
        T("Hamstring stretch seated", "Heel forward, lean from hips with flat back, 45 seconds each side.", 120, 15, "Stretch behind thigh, not back pain.", "Smaller lean."),
        T("Seated spinal twist", "Turn trunk gently each side, hold 30 seconds, repeat.", 150, 15, "Tall spine as you twist.", "Smaller twist."),
        T("Cool-down: breathing lying or seated", "Breathe in for 4, out for 6, let back relax.", 180, 0, "Release all effort.", "Natural breathing.")
      ] },
    { id: "morning-flexibility-flow", title: "Morning Flexibility Flow", cat: "Flexibility", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "A flowing morning stretch to undo night stiffness, starting in bed or seated. Move slowly, stop if pain or dizziness.",
      steps: [
        T("Warm-up: breathing and full body reach", "Reach arms overhead, point toes, stretch long like waking cat, breathe deeply.", 120, 10, "Long stretch, then relax.", "Reach one arm at a time."),
        R("Cat cow flow", "Seated or on hands and knees, round and arch back with breath.", 8, 1, 15, "Slow wave through spine.", "Seated smaller flow."),
        R("Side stretch flow", "Reach one arm overhead bending side, alternate flowing side to side.", 10, 1, 15, "Lengthen ribs each side.", "Seated side bends."),
        R("Hip circles and knee rocks", "Circle hips standing holding support, or rock knees lying.", 10, 1, 15, "Loosen hips gently.", "Seated hip shifts."),
        T("Forward fold gentle", "Sit or stand holding support, fold forward gently letting head hang, breathe 60 seconds.", 90, 10, "Bend knees, no forcing.", "Seated lean to thighs."),
        T("Cool-down: tall breathing", "Sit or stand tall, breathe slowly, ready for day.", 120, 0, "Tall and awake.", "Seated breathing.")
      ] },
    { id: "chair-flexibility", title: "Chair Flexibility", cat: "Flexibility", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Complete flexibility session from a sturdy chair. Ideal for limited mobility. Stretch gently, never into pain.",
      steps: [
        T("Warm-up: seated march and arm swings", "March feet, swing arms gently, warm up.", 120, 10, "Easy rhythm.", "Toe taps."),
        T("Neck, shoulder and arm stretches", "Ear to shoulder, arm across chest, overhead tricep stretch, 30 seconds each position.", 240, 10, "Gentle tension only.", "Smaller range."),
        T("Seated twist and side bend", "Twist each side 30 seconds, side bend each side 30 seconds.", 150, 10, "Tall spine.", "Smaller movements holding chair."),
        T("Seated hip and hamstring stretch", "Figure four 45 seconds each, heel forward lean 45 seconds each.", 240, 10, "Lean from hips, flat back.", "Ankle on shin, smaller lean."),
        T("Ankle and calf stretch seated", "Heel forward toe up, lean gently, 30 seconds each, ankle circles.", 120, 10, "Stretch calf gently.", "Ankle pumps only."),
        T("Cool-down: breathing with support", "Lean back, breathe slowly, relax shoulders.", 120, 0, "Finish calm and loose.", "Natural breathing.")
      ] },

    // ---------- RECOVERY ----------
    { id: "bed-recovery-breathing", title: "Bed Recovery and Breathing", cat: "Recovery", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Restorative bed session for tired, sore or low-energy days. No effort required. Stop any movement that hurts and simply breathe.",
      steps: [
        T("Warm-up: settling breathing", "Lie comfortably with pillow support, breathe in for 4, out for 6.", 180, 0, "Let bed support your full weight.", "Natural breathing."),
        R("Ankle pumps slow", "Point and flex feet slowly with breath.", 12, 1, 10, "Gentle circulation boost.", "Wiggle toes."),
        R("Knee rocks gentle", "Knees bent, rock side to side very gently.", 10, 1, 10, "Tiny range is fine.", "Pelvic tilts instead."),
        R("Arm reaches and shoulder rolls lying", "Reach arms overhead alternately, roll shoulders into bed.", 10, 1, 10, "Slow and soothing.", "Shoulder shrugs and release."),
        T("Body scan relaxation", "Scan attention slowly from toes to head, relaxing each part as you breathe out.", 240, 0, "No need to fix anything, just notice and release.", "Focus only on breathing."),
        T("Cool-down: gratitude breathing", "Breathe slowly, think of one thing body did for you today, rest.", 120, 0, "End with kindness to yourself.", "Rest quietly.")
      ] },
    { id: "evening-recovery-stretch", title: "Evening Recovery Stretch", cat: "Recovery", durMin: 20, level: "Gentle", intensity: "Low",
      desc: "Slow evening stretches to release day tension and prepare for sleep. Dim lights, move gently, never stretch into pain.",
      steps: [
        T("Warm-up: slow breathing seated or lying", "Breathe in nose, out mouth slowly, shoulders drop.", 180, 0, "Long out-breath.", "Natural breathing."),
        T("Neck and shoulder release", "Ear to shoulder 30 seconds each, shoulder rolls, chest opener.", 180, 10, "Gentle release.", "Shoulder rolls only."),
        T("Seated forward fold", "Sit, lean forward gently resting forearms on thighs, breathe 90 seconds.", 120, 10, "Let back round comfortably here.", "Lean only slightly, pillow on lap."),
        T("Hip figure four release", "Figure four stretch 60 seconds each side seated or lying.", 150, 10, "Breathe into hip.", "Ankle on shin."),
        T("Legs up rest", "Lie with legs up on wall, chair or pillows, breathe slowly.", 240, 0, "Legs supported fully, no effort.", "Pillow under knees lying flat."),
        T("Cool-down: sleep breathing", "Hands on belly, breathe in 4, out 6, let body sink into rest.", 180, 0, "Ready for sleep routine.", "Natural slow breathing.")
      ] },
    { id: "gentle-recovery-flow", title: "Gentle Recovery Flow", cat: "Recovery", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Easy flowing movements on recovery days between harder sessions. Keep effort very light. Stop if pain increases.",
      steps: [
        T("Warm-up: easy march or seated march", "March very easily, breathe deeply.", 180, 10, "Effort should feel easy.", "Seated toe taps."),
        R("Arm waves and waist turns", "Flow arms up and down, turn waist gently side to side.", 10, 1, 10, "Smooth like water.", "Seated flow."),
        R("Cat cow and spine twist seated", "Round and arch, then twist each side slowly.", 8, 1, 10, "Pain-free spinal movement.", "Smaller range."),
        R("Hip circles and ankle circles", "Circle hips holding support, circle ankles seated or standing.", 10, 1, 10, "Loosen every joint.", "Seated circles."),
        T("Gentle full body stretch", "Reach overhead, side bend each way, forward fold gentle, hold each 30 seconds.", 150, 10, "Mild stretch only.", "Seated stretches."),
        T("Cool-down: breathing and stillness", "Sit or stand quietly, breathe slowly, finish refreshed not tired.", 120, 0, "Recovery means leaving energy in tank.", "Seated breathing.")
      ] },
    { id: "joint-soothe-rest", title: "Joint Soothe and Rest", cat: "Recovery", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Very gentle joint movements and rest for sore or stiff days, seated or in bed. This does not replace medical care. Stop if pain worsens and seek advice if pain persists.",
      steps: [
        T("Warm-up: breathing and warmth", "Breathe slowly, rub hands together and place warm hands on sore joint if comfortable.", 120, 0, "Warmth and calm first.", "Breathing only."),
        R("Finger and wrist gentle motion", "Spread fingers, make soft fists, circle wrists slowly.", 10, 1, 10, "Pain-free range only.", "Finger spreads."),
        R("Shoulder shrugs and rolls", "Shrug shoulders up, drop them, roll slowly.", 10, 1, 10, "Release tension on drop.", "Smaller shrugs seated."),
        R("Knee and ankle gentle motion", "Seated knee extensions small range, ankle pumps and circles.", 12, 1, 10, "Move like oiling a hinge gently.", "Ankle pumps only."),
        R("Neck gentle nods", "Small yes and no nods, pain-free range.", 8, 1, 10, "Never force neck.", "Look side to side slightly."),
        T("Cool-down: rest breathing", "Rest hands on thighs or belly, breathe slowly, let joints settle.", 180, 0, "Rest is part of training.", "Natural breathing.")
      ] },
    { id: "sleep-ready-recovery", title: "Sleep-Ready Recovery", cat: "Recovery", durMin: 15, level: "Gentle", intensity: "Low",
      desc: "Bed-friendly wind-down to prepare body and mind for sleep. Do in dim light, ideally in bed. Stop movements that hurt and just breathe.",
      steps: [
        T("Warm-up: dim light breathing", "Lie or sit in bed, breathe in for 4, out for 6, let shoulders drop.", 180, 0, "Signal to body that day is ending.", "Natural breathing."),
        R("Progressive tense and release", "Tense feet 5 seconds release, then legs, glutes, fists, shoulders, face, each release fully.", 6, 1, 10, "Notice contrast between tense and relaxed.", "Skip tensing sore areas, just breathe into them."),
        R("Knee rocks and pelvic tilts", "Gentle knee rocks and pelvic tilts lying, very slow.", 10, 1, 10, "Soothing small movements.", "Pelvic tilts only."),
        T("Legs supported rest", "Pillow under knees, hands on belly, breathe slowly.", 240, 0, "Full support, no effort.", "Legs flat if pillow uncomfortable."),
        T("Body scan to sleep", "Scan toes to head relaxing each part, breathing out tension.", 240, 0, "If mind wanders, gently return to breath.", "Count breaths slowly."),
        T("Cool-down: quiet rest", "Rest quietly, breathe naturally, allow sleep to come.", 120, 0, "No need to try hard to sleep.", "Continue resting.")
      ] }
  ];

  window.IF_MEDITATIONS = [
    { id: "morning-calm", title: "Morning Calm", durMin: 8, desc: "Start the day steady and clear, seated or still in bed.", script: [
      "Sit or lie comfortably and let your shoulders drop.",
      "Breathe in slowly through your nose, and out even more slowly.",
      "Notice the feeling of air entering and leaving your body.",
      "Let yesterday rest where it is. Today is a fresh page.",
      "Feel your feet, your legs, and the support beneath you.",
      "With each breath out, soften your face and jaw.",
      "Choose one kind intention for today, simple and clear.",
      "Imagine carrying this calm into your first task.",
      "Breathe in energy for the day, breathe out any hurry.",
      "When you are ready, open your eyes and begin gently."
    ] },
    { id: "breathing-reset-446", title: "Breathing Reset (4-4-6)", durMin: 6, desc: "A simple breathing pattern to settle stress: in for 4, hold for 4, out for 6.", script: [
      "Sit tall with feet flat, hands resting on your thighs.",
      "Breathe in slowly for a count of four.",
      "Hold gently for a count of four, shoulders relaxed.",
      "Breathe out slowly for a count of six.",
      "Repeat, letting the out-breath be long and smooth.",
      "If holding feels uncomfortable, skip the hold and just breathe slowly.",
      "Notice your heartbeat and breathing becoming steadier.",
      "Let each round wash away a little tension.",
      "Continue for a few more rounds at your own pace.",
      "Finish with natural breathing and a moment of stillness."
    ] },
    { id: "body-scan-relaxation", title: "Body Scan Relaxation", durMin: 12, desc: "Slowly relax the whole body from toes to head, lying or seated.", script: [
      "Lie down or sit with full support, and close your eyes if comfortable.",
      "Breathe slowly and feel your body supported beneath you.",
      "Bring attention to your toes and feet, let them relax completely.",
      "Move attention to ankles, calves and knees, softening each part.",
      "Relax thighs, hips and glutes as you breathe out.",
      "Let belly and lower back soften, breathing naturally.",
      "Relax chest, shoulders, arms, hands and fingers.",
      "Soften neck, jaw, cheeks, forehead and scalp.",
      "Feel your whole body resting as one, heavy and calm.",
      "Stay here breathing quietly for a few moments.",
      "Wiggle fingers and toes gently when ready to return.",
      "Open your eyes slowly, carrying this relaxation with you."
    ] },
    { id: "evening-wind-down", title: "Evening Wind-Down", durMin: 10, desc: "Release the day and prepare for a restful evening.", script: [
      "Dim the lights if you can and settle into a comfortable seat.",
      "Breathe in slowly, and out with a gentle sigh.",
      "Let the events of today pass like clouds across the sky.",
      "You do not need to solve anything else tonight.",
      "Relax shoulders, neck and jaw with each out-breath.",
      "Think of one moment today you are grateful for.",
      "Forgive small mistakes, yours and others, and let them go.",
      "Feel your body growing heavier and more restful.",
      "Imagine tomorrow arriving gently, in its own time.",
      "Rest here in quiet breathing for a few moments.",
      "When ready, move slowly into your evening routine."
    ] },
    { id: "gratitude-pause", title: "Gratitude Pause", durMin: 6, desc: "A short pause to notice good things, large and small.", script: [
      "Sit comfortably and breathe slowly for a few breaths.",
      "Think of one person who has helped or cared for you.",
      "Silently thank them in your heart.",
      "Think of one thing your body did for you today.",
      "Thank your body, even if today was difficult.",
      "Notice one simple comfort around you right now.",
      "Let gratitude warm your chest as you breathe.",
      "Think of one hope you hold for tomorrow.",
      "Carry this grateful feeling into your next activity.",
      "Open your eyes gently when you are ready."
    ] },
    { id: "sleep-preparation", title: "Sleep Preparation", durMin: 12, desc: "A bedtime meditation to ease into sleep, done in bed.", script: [
      "Lie in bed in your most comfortable position.",
      "Breathe in for four counts, out for six counts.",
      "Let the bed hold your full weight, nothing to carry now.",
      "Relax feet and legs completely as you breathe out.",
      "Relax hips, belly and back, sinking deeper into rest.",
      "Relax shoulders, arms, hands, neck and face.",
      "Let thoughts drift past without following them.",
      "Each out-breath takes you closer to sleep.",
      "There is nowhere to go and nothing to do now.",
      "Rest in the quiet darkness, breathing naturally.",
      "Allow sleep to arrive in its own gentle time."
    ] },
    { id: "focus-and-clarity", title: "Focus and Clarity", durMin: 8, desc: "Clear mental fog and choose one clear next step.", script: [
      "Sit tall, feet flat, and breathe slowly and deeply.",
      "Let scattered thoughts settle like dust in still air.",
      "Focus only on the feeling of breathing for a few breaths.",
      "When mind wanders, gently bring it back without judgement.",
      "Picture your most important task today, clearly and simply.",
      "See yourself starting it calmly, one small step first.",
      "Let go of tasks that can wait until later.",
      "Breathe in clarity, breathe out confusion and hurry.",
      "Choose your one next step and hold it in mind.",
      "Open your eyes and begin that step now."
    ] },
    { id: "gentle-healing-rest", title: "Gentle Healing Rest", durMin: 10, desc: "Kind, restful meditation for sore, tired or recovering days. This supports rest and does not replace medical care.", script: [
      "Lie or sit with full support, wrapped warmly if you wish.",
      "Breathe gently, no need to breathe deeply if that hurts.",
      "Place a hand where you feel discomfort, if comfortable.",
      "Send kind attention there, without fighting the sensation.",
      "With each out-breath, imagine tension softening a little.",
      "Your body knows how to rest and repair, given time.",
      "Let yourself receive rest without guilt or hurry.",
      "Think of healing as slow and steady, like sunrise.",
      "Relax every part that can relax right now.",
      "Stay resting here for as long as you need.",
      "When ready, move very slowly and gently."
    ] },
    { id: "midday-reset", title: "Midday Reset", durMin: 5, desc: "A five minute reset in the middle of a busy day.", script: [
      "Pause what you are doing and sit comfortably.",
      "Breathe in slowly, out even more slowly, three times.",
      "Roll shoulders and relax neck and jaw.",
      "Let go of the morning, it is already done.",
      "Notice how your body feels and what it needs now.",
      "Choose one priority for the rest of today.",
      "Breathe in fresh energy, breathe out fatigue.",
      "Open your eyes and continue with calm focus."
    ] }
  ];
})();
