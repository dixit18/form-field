export const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const projects = [
  {
    slug: "dune-house",
    name: "Dune House",
    place: "Comporta, Portugal",
    year: "2025",
    type: "Residence",
    exterior:
      "A low concrete house among coastal pines and golden dune grasses",
    interior: "Walnut furniture and floor-to-ceiling glass facing the pines",
    idea: "A house drawn from the line of the dunes.",
    text: "The highest point on the site belongs to a pine. We kept the roof beneath its canopy, then pulled the glass back from the edge of the slab. In summer the terrace becomes the largest room in the house.",
    detail:
      "The grain of the timber shutters repeats in the cast concrete. One surface darkens with age while the other slowly bleaches in the salt air.",
  },
  {
    slug: "still-ridge",
    name: "Still Ridge",
    place: "Voss, Norway",
    year: "2024",
    type: "Retreat",
    exterior: "Dark timber cabin glowing against a misty mountain forest",
    interior: "A pale timber living space under the pitched roof",
    idea: "A warm room at the edge of the tree line.",
    text: "The walk in takes twenty minutes. From the trail, the cabin reads as a single dark roof among the spruce. Only at the last turn does the long window come into view.",
    detail:
      "Inside, the roof pitch remains visible from end to end. Pale boards carry the little daylight available in winter deep into the plan.",
  },
  {
    slug: "tierra",
    name: "Casa Tierra",
    place: "Oaxaca, Mexico",
    year: "2023",
    type: "Gallery",
    exterior:
      "Tall earthen red walls enclosing a narrow approach under blue sky",
    interior: "Sculpture lit from above in an earth-walled gallery",
    idea: "A gallery measured in changing light.",
    text: "Two walls overlap to form a long, shaded entrance. The turn between them is deliberate. It gives the eye time to adjust from the glare of the street to the low light of the gallery.",
    detail:
      "An opening in the roof brings a moving patch of sunlight onto the wall. The same sculpture casts a different shadow by the hour.",
  },
  {
    slug: "water-court",
    name: "Water Court",
    place: "Kyoto, Japan",
    year: "2022",
    type: "Bathhouse",
    exterior: "Stone courtyard with a maple reflected in a still pool",
    interior: "Morning light entering a stone bath through a timber screen",
    idea: "A quiet interval between street and water.",
    text: "A shallow pond occupies the centre of the plan. Each room looks across it to the same maple, first at eye level on arrival, then from just above the water as bathers settle in.",
    detail:
      "The spacing of the timber screen follows the sight lines from the lane. From the baths the slats frame the garden. From outside they close into a continuous wall.",
  },
];
export type Project = (typeof projects)[number];
export const url = (p: Project) => base + "/projects/" + p.slug + "/";
export const photo = (id: string) => base + "/images/" + id + ".webp";
export const number = (i: number) => String(i + 1).padStart(2, "0");
