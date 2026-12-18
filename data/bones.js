/*
  OSTEODEX — 206-bone adult human osteology dataset.
  Each entry is one bone "kind"; `count` is how many of that bone an adult has.
  The counts add up to exactly 206 (80 axial + 126 appendicular).
  Loaded with a plain <script> tag so it works on file:// and GitHub Pages.
*/
(function () {
  "use strict";

  // division: "axial" | "appendicular"
  // region:   "cranial" | "facial" | "ossicles" | "hyoid" | "spine" | "thorax"
  //           | "pectoral" | "upper" | "pelvic" | "lower"
  // type:     "long" | "short" | "flat" | "irregular" | "sesamoid"
  const B = (id, name, common, count, division, region, group, type, pearl) =>
    ({ id, name, common, count, division, region, group, type, pearl });

  window.BONES_DATA = [
    /* ───────── AXIAL · CRANIAL (8) ───────── */
    B("frontal", "Frontal bone", "Forehead bone", 1, "axial", "cranial", "Cranial", "flat",
      "Forms the forehead and roofs of the orbits; houses the frontal sinuses. Joins the parietals at the coronal suture."),
    B("parietal", "Parietal bone", "Side/roof of skull", 2, "axial", "cranial", "Cranial", "flat",
      "Paired roof bones meeting at the sagittal suture. Flat skull bones form by intramembranous ossification (no cartilage model)."),
    B("temporal", "Temporal bone", "Temple bone", 2, "axial", "cranial", "Cranial", "irregular",
      "Petrous part houses the inner ear (cochlea, vestibule, semicircular canals) and the ossicles; articulates with the mandible at the TMJ."),
    B("occipital", "Occipital bone", "Back of skull", 1, "axial", "cranial", "Cranial", "flat",
      "Contains the foramen magnum, where the brainstem becomes the spinal cord; occipital condyles articulate with C1 (atlas)."),
    B("sphenoid", "Sphenoid bone", "Butterfly bone", 1, "axial", "cranial", "Cranial", "irregular",
      "Keystone of the cranial floor; the sella turcica cradles the pituitary gland — the link to the hypothalamic-pituitary axis."),
    B("ethmoid", "Ethmoid bone", "Sieve bone", 1, "axial", "cranial", "Cranial", "irregular",
      "Cribriform plate lets olfactory nerve (CN I) fibers pass — smell is the only sense that does not relay through the thalamus first."),

    /* ───────── AXIAL · FACIAL (14) ───────── */
    B("maxilla", "Maxilla", "Upper jaw", 2, "axial", "facial", "Facial", "irregular",
      "Holds the upper teeth and the maxillary sinus; all facial bones except the mandible articulate with it."),
    B("zygomatic", "Zygomatic bone", "Cheekbone", 2, "axial", "facial", "Facial", "irregular",
      "Forms the cheek prominence and lateral orbit wall; joins the temporal bone's process to form the zygomatic arch."),
    B("nasal", "Nasal bone", "Bridge of nose", 2, "axial", "facial", "Facial", "flat",
      "Two small bones forming the bridge of the nose; the rest of the external nose is hyaline cartilage."),
    B("lacrimal", "Lacrimal bone", "Tear bone", 2, "axial", "facial", "Facial", "flat",
      "Smallest facial bones, in the medial orbit wall; contain the groove for the tear (nasolacrimal) duct. Lacrima = tear."),
    B("palatine", "Palatine bone", "Back of hard palate", 2, "axial", "facial", "Facial", "irregular",
      "L-shaped bones forming the posterior hard palate; separates the oral and nasal cavities."),
    B("inferior-nasal-concha", "Inferior nasal concha", "Lower turbinate", 2, "axial", "facial", "Facial", "irregular",
      "Scroll-shaped bones that create turbulent airflow, warming and humidifying inhaled air before it reaches the alveoli."),
    B("vomer", "Vomer", "Plow bone", 1, "axial", "facial", "Facial", "flat",
      "Single bone forming the lower part of the nasal septum (with the ethmoid's perpendicular plate above it)."),
    B("mandible", "Mandible", "Lower jaw", 1, "axial", "facial", "Facial", "irregular",
      "The only movable skull bone (besides the ossicles); articulates at the TMJ, a synovial joint."),

    /* ───────── AXIAL · AUDITORY OSSICLES (6) ───────── */
    B("malleus", "Malleus", "Hammer", 2, "axial", "ossicles", "Auditory Ossicles", "irregular",
      "Attached to the tympanic membrane; first of three ossicles that amplify sound into the inner ear. Classic MCAT sound-transduction pathway."),
    B("incus", "Incus", "Anvil", 2, "axial", "ossicles", "Auditory Ossicles", "irregular",
      "Middle ossicle linking malleus to stapes. The ossicle lever system plus the eardrum-to-oval-window area ratio boosts pressure ~20x."),
    B("stapes", "Stapes", "Stirrup", 2, "axial", "ossicles", "Auditory Ossicles", "irregular",
      "Smallest bone in the body; its footplate pushes the oval window, creating fluid waves in the cochlea."),

    /* ───────── AXIAL · HYOID (1) ───────── */
    B("hyoid", "Hyoid bone", "Tongue bone", 1, "axial", "hyoid", "Hyoid", "irregular",
      "The only bone that does not articulate with any other bone; anchors tongue muscles and helps swallowing."),

    /* ───────── AXIAL · VERTEBRAL COLUMN (26) ───────── */
    B("atlas", "Atlas (C1)", "First neck vertebra", 1, "axial", "spine", "Vertebral Column", "irregular",
      "No body and no spinous process; holds up the skull. The atlanto-occipital joint allows the 'yes' nod."),
    B("axis", "Axis (C2)", "Second neck vertebra", 1, "axial", "spine", "Vertebral Column", "irregular",
      "Has the dens (odontoid process), a pivot for C1; the atlanto-axial joint allows the 'no' rotation."),
    B("cervical-c3-c7", "Cervical vertebrae C3–C7", "Neck vertebrae", 5, "axial", "spine", "Vertebral Column", "irregular",
      "Have transverse foramina for the vertebral arteries. C7 (vertebra prominens) has the palpable long spinous process."),
    B("thoracic-vertebrae", "Thoracic vertebrae T1–T12", "Mid-back vertebrae", 12, "axial", "spine", "Vertebral Column", "irregular",
      "Have costal facets where the ribs articulate; one thoracic vertebra per rib pair (12)."),
    B("lumbar-vertebrae", "Lumbar vertebrae L1–L5", "Lower-back vertebrae", 5, "axial", "spine", "Vertebral Column", "irregular",
      "Largest vertebral bodies because they bear the most body weight. The spinal cord ends around L1–L2."),
    B("sacrum", "Sacrum", "Tailbone base", 1, "axial", "spine", "Vertebral Column", "irregular",
      "Five sacral vertebrae fused into one bone; joins the coxal bones at the sacroiliac joints."),
    B("coccyx", "Coccyx", "Tailbone", 1, "axial", "spine", "Vertebral Column", "irregular",
      "Usually 3–5 small fused vertebrae counted as one bone; a vestigial tail — a classic evolution example."),

    /* ───────── AXIAL · THORACIC CAGE (25) ───────── */
    B("sternum", "Sternum", "Breastbone", 1, "axial", "thorax", "Thoracic Cage", "flat",
      "Three parts fuse: manubrium, body and xiphoid process. Flat bones like the sternum keep red marrow (hematopoiesis) in adults."),
    B("true-ribs", "True ribs (1–7)", "True ribs", 14, "axial", "thorax", "Thoracic Cage", "flat",
      "Attach directly to the sternum by their own costal cartilage. Rib movement changes thoracic volume (Boyle's law) during breathing."),
    B("false-ribs", "False ribs (8–10)", "False ribs", 6, "axial", "thorax", "Thoracic Cage", "flat",
      "Attach to the sternum indirectly, via the costal cartilage of rib 7."),
    B("floating-ribs", "Floating ribs (11–12)", "Floating ribs", 4, "axial", "thorax", "Thoracic Cage", "flat",
      "No anterior attachment at all. Technically a subset of false ribs; they partly shield the kidneys."),

    /* ───────── APPENDICULAR · PECTORAL GIRDLE (4) ───────── */
    B("clavicle", "Clavicle", "Collarbone", 2, "appendicular", "pectoral", "Pectoral Girdle", "long",
      "The only bony link between the arm and the axial skeleton; first bone to start ossifying in the fetus and the most commonly fractured."),
    B("scapula", "Scapula", "Shoulder blade", 2, "appendicular", "pectoral", "Pectoral Girdle", "flat",
      "Shallow glenoid cavity gives the shoulder huge range of motion at the cost of stability — a mobility vs. stability trade-off."),

    /* ───────── APPENDICULAR · UPPER LIMB (60) ───────── */
    B("humerus", "Humerus", "Upper arm bone", 2, "appendicular", "upper", "Arm & Forearm", "long",
      "Classic long bone: diaphysis (shaft) plus epiphyses with growth plates. The biceps/triceps on it are an antagonistic muscle pair."),
    B("radius", "Radius", "Thumb-side forearm bone", 2, "appendicular", "upper", "Arm & Forearm", "long",
      "Lateral (thumb side) in anatomical position; rotates around the ulna during pronation and supination."),
    B("ulna", "Ulna", "Pinky-side forearm bone", 2, "appendicular", "upper", "Arm & Forearm", "long",
      "Medial forearm bone; its olecranon is the point of the elbow — the elbow is a lever with the joint as fulcrum."),
    B("scaphoid", "Scaphoid", "Boat-shaped carpal", 2, "appendicular", "upper", "Carpals", "short",
      "Most commonly fractured carpal; blood enters distally, so a break can cut supply to the proximal part."),
    B("lunate", "Lunate", "Moon-shaped carpal", 2, "appendicular", "upper", "Carpals", "short",
      "Proximal row carpal; most commonly dislocated carpal. Short bones are roughly cube-shaped and give stability with small gliding moves."),
    B("triquetrum", "Triquetrum", "Triangular carpal", 2, "appendicular", "upper", "Carpals", "short",
      "Proximal row, pinky side; the pisiform sits on top of it."),
    B("pisiform", "Pisiform", "Pea-shaped carpal", 2, "appendicular", "upper", "Carpals", "sesamoid",
      "A sesamoid bone sitting inside the flexor carpi ulnaris tendon — like the patella, but in the wrist."),
    B("trapezium", "Trapezium", "Thumb-base carpal", 2, "appendicular", "upper", "Carpals", "short",
      "Forms the saddle joint with metacarpal I, which makes the opposable thumb possible."),
    B("trapezoid", "Trapezoid", "Small four-sided carpal", 2, "appendicular", "upper", "Carpals", "short",
      "Smallest bone of the distal carpal row; articulates with metacarpal II."),
    B("capitate", "Capitate", "Head-shaped carpal", 2, "appendicular", "upper", "Carpals", "short",
      "Largest carpal, at the center of the wrist; usually the first carpal to ossify (useful in bone-age X-rays)."),
    B("hamate", "Hamate", "Hooked carpal", 2, "appendicular", "upper", "Carpals", "short",
      "Has a hook (hamulus) that forms part of the carpal tunnel's edge. Mnemonic for all 8: 'Some Lovers Try Positions That They Can't Handle'."),
    B("metacarpal-1", "Metacarpal I", "Thumb palm bone", 2, "appendicular", "upper", "Metacarpals", "long",
      "Shortest, thickest metacarpal; its saddle joint with the trapezium allows opposition."),
    B("metacarpal-2", "Metacarpal II", "Index palm bone", 2, "appendicular", "upper", "Metacarpals", "long",
      "Longest metacarpal. Metacarpals are long bones despite being small — 'long' means longer than wide, not big."),
    B("metacarpal-3", "Metacarpal III", "Middle palm bone", 2, "appendicular", "upper", "Metacarpals", "long",
      "Articulates with the capitate; has a styloid process at its base."),
    B("metacarpal-4", "Metacarpal IV", "Ring palm bone", 2, "appendicular", "upper", "Metacarpals", "long",
      "Thin metacarpal articulating mainly with the hamate."),
    B("metacarpal-5", "Metacarpal V", "Pinky palm bone", 2, "appendicular", "upper", "Metacarpals", "long",
      "Its neck is the classic 'boxer's fracture' site from punching."),
    B("hand-proximal-phalanges", "Proximal phalanges (hand)", "Finger bones, base row", 10, "appendicular", "upper", "Hand Phalanges", "long",
      "One per digit (5 per hand). Phalanx = singular, phalanges = plural."),
    B("hand-intermediate-phalanges", "Intermediate phalanges (hand)", "Finger bones, middle row", 8, "appendicular", "upper", "Hand Phalanges", "long",
      "Only 4 per hand — the thumb (pollex) has no middle phalanx, which is why the hand has 14 phalanges, not 15."),
    B("hand-distal-phalanges", "Distal phalanges (hand)", "Fingertip bones", 10, "appendicular", "upper", "Hand Phalanges", "long",
      "One per digit; support the fingertip pad and nail bed."),

    /* ───────── APPENDICULAR · PELVIC GIRDLE (2) ───────── */
    B("coxal", "Coxal bone (os coxae)", "Hip bone", 2, "appendicular", "pelvic", "Pelvic Girdle", "irregular",
      "Ilium, ischium and pubis fuse at the acetabulum (hip socket) by adulthood. The female pelvis is wider with a larger inlet — adaptation for childbirth."),

    /* ───────── APPENDICULAR · LOWER LIMB (60) ───────── */
    B("femur", "Femur", "Thigh bone", 2, "appendicular", "lower", "Thigh & Leg", "long",
      "Longest and strongest bone. Its marrow cavity holds yellow marrow (fat) in adults; red marrow remains in its proximal end."),
    B("patella", "Patella", "Kneecap", 2, "appendicular", "lower", "Thigh & Leg", "sesamoid",
      "Largest sesamoid bone, inside the quadriceps tendon; increases the quadriceps' lever arm (torque) at the knee."),
    B("tibia", "Tibia", "Shinbone", 2, "appendicular", "lower", "Thigh & Leg", "long",
      "Medial, weight-bearing leg bone. Wolff's law: bone remodels to match the loads put on it."),
    B("fibula", "Fibula", "Calf bone", 2, "appendicular", "lower", "Thigh & Leg", "long",
      "Thin lateral leg bone that bears little weight; mainly anchors muscles and forms the lateral ankle (lateral malleolus)."),
    B("calcaneus", "Calcaneus", "Heel bone", 2, "appendicular", "lower", "Tarsals", "short",
      "Largest tarsal; the Achilles (calcaneal) tendon attaches here — a lever for calf muscles when standing on tiptoe."),
    B("talus", "Talus", "Ankle bone", 2, "appendicular", "lower", "Tarsals", "short",
      "Transfers body weight from the tibia to the foot; no muscles attach to it."),
    B("navicular", "Navicular", "Boat-shaped tarsal", 2, "appendicular", "lower", "Tarsals", "short",
      "Sits on the medial side between the talus and the cuneiforms; keystone of the medial arch."),
    B("medial-cuneiform", "Medial cuneiform", "Inner wedge tarsal", 2, "appendicular", "lower", "Tarsals", "short",
      "Largest cuneiform; articulates with metatarsal I. Cuneiform = wedge-shaped."),
    B("intermediate-cuneiform", "Intermediate cuneiform", "Middle wedge tarsal", 2, "appendicular", "lower", "Tarsals", "short",
      "Smallest cuneiform; articulates with metatarsal II."),
    B("lateral-cuneiform", "Lateral cuneiform", "Outer wedge tarsal", 2, "appendicular", "lower", "Tarsals", "short",
      "Articulates with metatarsal III and the cuboid."),
    B("cuboid", "Cuboid", "Cube-shaped tarsal", 2, "appendicular", "lower", "Tarsals", "short",
      "Lateral tarsal; articulates with metatarsals IV and V. Mnemonic for all 7: 'Tiger Cubs Need MILC'."),
    B("metatarsal-1", "Metatarsal I", "Big-toe sole bone", 2, "appendicular", "lower", "Metatarsals", "long",
      "Shortest and thickest metatarsal; bears the most weight during push-off when walking."),
    B("metatarsal-2", "Metatarsal II", "Second sole bone", 2, "appendicular", "lower", "Metatarsals", "long",
      "Longest metatarsal; common site of stress fractures from repeated load."),
    B("metatarsal-3", "Metatarsal III", "Third sole bone", 2, "appendicular", "lower", "Metatarsals", "long",
      "Articulates with the lateral cuneiform."),
    B("metatarsal-4", "Metatarsal IV", "Fourth sole bone", 2, "appendicular", "lower", "Metatarsals", "long",
      "Articulates with the cuboid."),
    B("metatarsal-5", "Metatarsal V", "Little-toe sole bone", 2, "appendicular", "lower", "Metatarsals", "long",
      "Has a tuberosity at its base where the fibularis brevis tendon attaches."),
    B("foot-proximal-phalanges", "Proximal phalanges (foot)", "Toe bones, base row", 10, "appendicular", "lower", "Foot Phalanges", "long",
      "One per toe (5 per foot). Same 14-per-limb pattern as the hand."),
    B("foot-intermediate-phalanges", "Intermediate phalanges (foot)", "Toe bones, middle row", 8, "appendicular", "lower", "Foot Phalanges", "long",
      "Only 4 per foot — the big toe (hallux) has no middle phalanx."),
    B("foot-distal-phalanges", "Distal phalanges (foot)", "Toe-tip bones", 10, "appendicular", "lower", "Foot Phalanges", "long",
      "One per toe; support the toe pads and nails."),
  ];

  // Human-readable labels for the region filters.
  window.BONE_REGIONS = {
    cranial: "Cranial", facial: "Facial", ossicles: "Ossicles", hyoid: "Hyoid",
    spine: "Spine", thorax: "Thorax", pectoral: "Pectoral", upper: "Upper Limb",
    pelvic: "Pelvic", lower: "Lower Limb",
  };
})();
