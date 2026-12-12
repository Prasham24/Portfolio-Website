export type CollectionName = "01_AR_VR_Assets" | "02_Archviz" | "03_Product_Lookdev" | "04_Animation_Studies";

export type Work = {
  id: string;
  title: string;
  outlinerName: string;
  collection: CollectionName;
  frame: number;
  image: string;
  alt: string;
  description: string;
  directorNotes?: string;
  breakdownImage?: string; // Optional wireframe or playblast still for draggable split-screen wipe
  telemetry: {
    polycount: string;
    textures: string;
    pipeline: string;
  };
  model?: string;
  video?: string;
  link?: string;
};

export const portfolio = {
  name: "PRASHAM ASERI", // <-- Replace with your real name
  role: "3D Generalist & Animator",
  location: "Hyderabad, IN • Open to Studio & Remote Roles",
  resume: "/resume.pdf",
  totalFrames: 240,
  fps: 24,
  works: [
    {
      id: "lounge-chair",
      title: "Mid-Century Lounge Chair",
      outlinerName: "Lounge_Chair_AR.glb",
      collection: "01_AR_VR_Assets",
      frame: 10,
      image: "/renders/Eames_Front.jpg",
      alt: "Mid-Century Lounge Chair 3D asset",
      model: "/models/lounge-chair.glb",
      description:
        "A real-time study of molded walnut, soft leather and polished metal, built for mobile AR.",
      directorNotes: "Single 0–1 UV atlas at 2048x2048; bottom glides grounded at Z=0.0 for instant floor detection.",
      telemetry: {
        polycount: "11,452 Tris",
        textures: "2048x2048 PBR Atlas",
        pipeline: "Blender 5.2 • Substance • glTF 2.0",
      },
    },
    {
      id: "courtyard-villa",
      title: "2BHK Courtyard Villa",
      outlinerName: "Courtyard_Villa_UE5",
      collection: "02_Archviz",
      frame: 65,
      image: "/renders/villa.jpg",
      breakdownImage: "/renders/villa.jpg", // <-- Replace with clay/wireframe pass for split-screen wipe!
      alt: "Architectural visualization of a modern courtyard villa",
      video: "/videos/villa-walkthrough.mp4",
      description:
        "Real-time architectural walkthrough in Unreal Engine 5.7 featuring dynamic daylight and twilight Lumen lighting states.",
      directorNotes: "Lumen global illumination with custom modular courtyard greenery and exposed concrete trim sheets.",
      telemetry: {
        polycount: "Real-Time Nanite / Lumen",
        textures: "Trim Sheets + Tileables",
        pipeline: "Blender 5.2 • Unreal Engine 5.7",
      },
    },
    {
      id: "luxury-watch",
      title: "Luxury Chronograph Watch",
      outlinerName: "Chronograph_Macro_Lookdev",
      collection: "03_Product_Lookdev",
      frame: 120,
      image: "/renders/watch.jpg",
      breakdownImage: "/renders/watch.jpg", // <-- Replace with wireframe pass for split-screen wipe!
      alt: "Studio product visualization of a mechanical watch",
      video: "/videos/watch-commercial.mp4",
      description:
        "Commercial product visualization exploring precision mechanical detailing, anisotropic brushed metal, and studio area lighting.",
      directorNotes: "3-point softbox rim rig with AgX tone mapping to preserve specular highlights on sapphire crystal.",
      telemetry: {
        polycount: "High-Detail SubD",
        textures: "Procedural + 4K Maps",
        pipeline: "Blender 5.2 Cycles • AgX",
      },
    },
    {
      id: "pendulum-study",
      title: "Pendulum Motion Study",
      outlinerName: "01_Pendulum_Arcs_24fps",
      collection: "04_Animation_Studies",
      frame: 175,
      image: "/renders/pendulum.jpg",
      alt: "Pendulum animation study",
      video: "/videos/pendulum.mp4",
      description:
        "Looping motion study exploring pendulum arcs, overlapping action, and ease-in/ease-out curve spacing.",
      directorNotes: "Blocked with stepped keys, then polished in the Graph Editor. Step through the apex to see the spacing tighten.",
      telemetry: {
        polycount: "Rigged Prop Study",
        textures: "Viewport / Cycles Playblast",
        pipeline: "Blender 5.2 • Graph Editor",
      },
    },
    {
      id: "bouncing-ball",
      title: "Bouncing Ball Weight Study",
      outlinerName: "02_Bouncing_Ball_Weight",
      collection: "04_Animation_Studies",
      frame: 225,
      image: "/renders/bounce.jpg",
      alt: "Bouncing ball animation study",
      video: "/videos/bounce.mp4",
      description:
        "Foundational animation study focusing on gravity, volume-preserving squash-and-stretch, and momentum decay.",
      directorNotes: "Asymmetric parabolic arcs with crisp 2-frame contact compression on impact.",
      telemetry: {
        polycount: "Keyframe Polish Study",
        textures: "Studio Lookdev",
        pipeline: "Blender 5.2",
      },
    },
  ] as Work[],
  software: ["Blender 5.2", "Unreal Engine 5.7", "Substance 3D Painter", "Maya", "glTF 2.0 / WebXR"],
  contact: [
    { label: "ArtStation", url: "https://artstation.com/prasham" },
    { label: "Sketchfab", url: "https://sketchfab.com/prashamaseri" },
    { label: "LinkedIn", url: "https://linkedin.com/in/prashamaseri" },
    { label: "Email", url: "mailto:prashamaseri@gmail.com" },
  ],
};
