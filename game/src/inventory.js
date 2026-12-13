// Dimensions in metres, volume ratings in US gallons. The builder checks
// the actual footprint against the selected furniture before construction.
const glass = (shape, group, sizes) => sizes.map(([gallons, width, depth, height, name]) => ({
  id: shape + '-' + gallons, name, group, shape, gallons, width, depth, height,
  color: { box: '#74bfc4', cube: '#8fcadb', cylinder: '#6bbfbc', bow: '#7ea7d1' }[shape],
  description: [gallons + ' gal', Math.round(width * 100) + ' × ' + Math.round(depth * 100) +
    ' cm base', Math.round(height * 100) + ' cm tall'].join(' · ')
}))

export const tanks = [
  ...glass('box', 'Classic', [
    [5, 0.40, 0.20, 0.24, 'Desktop Mini'],
    [10, 0.51, 0.26, 0.29, 'Clearwater 10'],
    [15, 0.61, 0.31, 0.31, 'Willow 15'],
    [20, 0.76, 0.31, 0.33, 'Twenty Long'],
    [29, 0.76, 0.31, 0.47, 'Classic 29'],
    [40, 0.91, 0.46, 0.37, 'Breeder 40'],
    [55, 1.22, 0.33, 0.53, 'Longview 55'],
    [75, 1.22, 0.47, 0.51, 'Vista 75'],
    [90, 1.22, 0.47, 0.60, 'Highline 90']
  ]),
  ...glass('cube', 'Cubes', [
    [2, 0.20, 0.20, 0.20, 'Shrimp Cube'],
    [4, 0.25, 0.25, 0.25, 'Pebble Cube'],
    [7, 0.30, 0.30, 0.30, 'Moss Cube'],
    [11, 0.35, 0.35, 0.35, 'Garden Cube'],
    [16, 0.40, 0.40, 0.40, 'Brook Cube'],
    [24, 0.45, 0.45, 0.45, 'Lagoon Cube'],
    [32, 0.50, 0.50, 0.50, 'Reef Cube'],
    [55, 0.60, 0.60, 0.60, 'Gallery Cube']
  ]),
  ...glass('bow', 'Bowfront', [
    [8, 0.42, 0.27, 0.31, 'Raindrop 8'],
    [16, 0.50, 0.35, 0.41, 'Seashell 16'],
    [30, 0.76, 0.39, 0.46, 'Bayside 30'],
    [46, 0.92, 0.44, 0.51, 'Cove 46'],
    [72, 1.22, 0.46, 0.58, 'Bay Window 72'],
    [100, 1.52, 0.51, 0.58, 'Moon Bay 100'],
    [155, 1.83, 0.61, 0.62, 'Grand Arc 155']
  ]),
  ...glass('cylinder', 'Round', [
    [3, 0.24, 0.24, 0.26, 'Dewdrop'],
    [5, 0.28, 0.28, 0.32, 'Pearl 5'],
    [10, 0.35, 0.35, 0.40, 'Halo 10'],
    [20, 0.46, 0.46, 0.46, 'Roundhouse 20'],
    [40, 0.58, 0.58, 0.58, 'Orbital 40'],
    [60, 0.64, 0.64, 0.71, 'Ocean Column']
  ]),
  ...glass('box', 'Panoramic', [
    [6, 0.60, 0.20, 0.20, 'Shrimp Stream'],
    [12, 0.90, 0.23, 0.23, 'Riverbed 12'],
    [22, 0.91, 0.31, 0.30, 'Open Shoal 22'],
    [33, 1.22, 0.33, 0.32, 'Low Tide 33'],
    [100, 1.52, 0.51, 0.50, 'Horizon 100'],
    [125, 1.83, 0.47, 0.56, 'Reef Wall 125'],
    [180, 1.83, 0.61, 0.62, 'Open Water 180'],
    [250, 2.10, 0.70, 0.66, 'Showcase 250'],
    [350, 2.50, 0.78, 0.70, 'Estuary 350'],
    [500, 2.80, 0.84, 0.82, 'River Giant 500']
  ]),
  { id: 'pond', name: 'Garden Pond', group: 'Pond', shape: 'cylinder', gallons: 1500,
    width: 4.2, depth: 3, height: 0.66, color: '#529c98',
    description: 'A 1,500 gal freshwater pond for koi and other hardy fish.' }
]

const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export const filters = [
  ['Seed Sponge', 'Sponge', 'sponge', 5, '83aaa0', 'Tiny air-driven bubbles for shrimp gardens.'],
  ['Moss Sponge', 'Sponge', 'sponge', 10, '587864', 'Gentle circulation for long fins and baby shrimp.'],
  ['Twin Sponge', 'Sponge', 'sponge', 20, '455c60', 'Two foam blocks support a small community.'],
  ['Deep Foam', 'Sponge', 'sponge', 40, '34555d', 'An oversized foam core for steady biological filtration.'],
  ['Slimline Mini', 'Internal', 'internal', 15, '547480', 'A narrow housing hides neatly behind tall plants.'],
  ['Stream 30', 'Internal', 'internal', 30, '304f55', 'A compact pump recirculates water along the back wall.'],
  ['Current 55', 'Internal', 'internal', 55, '444d5c', 'A broad spray bar spreads the return flow.'],
  ['Reed 75', 'Internal', 'internal', 75, '52746b', 'Layered foam traps fine particles in a busy community.'],
  ['Cascade Mini', 'Hang-on', 'hang', 10, '789cac', 'A quiet waterfall leaves the interior open.'],
  ['Brook 25', 'Hang-on', 'hang', 25, '547984', 'A small spillway keeps the surface moving.'],
  ['Brook 50', 'Hang-on', 'hang', 50, '456875', 'A wide external basket holds extra media.'],
  ['Falls 90', 'Hang-on', 'hang', 90, '385560', 'Two spillways circulate a longer tank.'],
  ['Pebble 40', 'Canister', 'canister', 40, '4b736b', 'A small external canister keeps hardware out of sight.'],
  ['Grove 80', 'Canister', 'canister', 80, '49706b', 'Silent external circulation for larger planted scenes.'],
  ['River 125', 'Canister', 'canister', 125, '447d8b', 'Packed trays of porous stone carry a heavy biological load.'],
  ['Delta 200', 'Canister', 'canister', 200, '396779', 'A large canister with a continuous polishing stage.'],
  ['Twin Delta', 'Canister', 'canister', 300, '355362', 'Two canisters share the waste of large river fish.'],
  ['Tidepool Sump', 'Sump', 'sump', 100, '489da5', 'A hidden reservoir leaves the main display unobstructed.'],
  ['Reef Sump', 'Sump', 'sump', 250, '3b8994', 'Large chambers maintain clear water in a reef display.'],
  ['Estuary Sump', 'Sump', 'sump', 500, '326679', 'High-volume filtration for the largest indoor aquariums.'],
  ['Lily Biofalls', 'Pond', 'pond', 750, '638454', 'A gentle return for a lightly stocked garden pond.'],
  ['Garden Biofilter', 'Pond', 'pond', 1500, '57775b', 'A buried biofilter handles a full koi pond.'],
  ['Wetland Filter', 'Pond', 'pond', 2500, '486647', 'An oversized planted filter for a busy garden pond.']
].map(([name, group, shape, capacity, color, description]) => ({
  id: slug(name), name, group, shape, capacity, color: '#' + color, description, water: 'both'
}))

export const lights = [
  ['Honey Glow', 'Clip-on', 'clip', 1, 'ffd295', 'A small pool of warm light for shade plants.'],
  ['Pearl Clip', 'Clip-on', 'clip', 2, 'fff8e2', 'Soft, even white for a desktop garden.'],
  ['Frost Clip', 'Clip-on', 'clip', 2, 'ceecff', 'Crisp cool light for sparkling blue scales.'],
  ['Sprout Clip', 'Clip-on', 'clip', 3, 'fff0d5', 'Concentrated daylight reaches a tiny planted carpet.'],
  ['Fern Shade', 'LED bars', 'bar', 1, 'd5eed2', 'A muted green cast like light beneath a canopy.'],
  ['Soft Daylight', 'LED bars', 'bar', 2, 'fff5e0', 'Balanced neutral light shows natural fish colors.'],
  ['Clear Sky', 'LED bars', 'bar', 2, 'daefff', 'A cool wash of light from end to end.'],
  ['Golden Hour', 'LED bars', 'bar', 2, 'ffba78', 'Amber side light enriches reds, golds and warm sand.'],
  ['Plant Spectrum', 'LED bars', 'bar', 3, 'ffe2ec', 'Bright broad-spectrum light for demanding stems.'],
  ['Reef Blue', 'LED bars', 'bar', 3, '6eb4ff', 'An intense blue cast brings out coral fluorescence.'],
  ['Moonbeam', 'Pendants', 'pendant', 1, '929dfb', 'A quiet violet shimmer over shadowy rockwork.'],
  ['Amber Glass', 'Pendants', 'pendant', 2, 'ffce87', 'A warm circle of light reminiscent of a forest stream.'],
  ['Tropical Noon', 'Pendants', 'pendant', 3, 'fffbd5', 'Brilliant overhead sun for lush aquatic growth.'],
  ['Lagoon Sun', 'Pendants', 'pendant', 3, '8de9ff', 'Turquoise overhead light recalls clear reef shallows.'],
  ['Rose Quartz', 'Spots', 'spot', 2, 'ffa8cc', 'A blush spotlight adds rosy highlights to stone.'],
  ['Blue Hour', 'Spots', 'spot', 1, '639dff', 'A narrow blue beam creates deep twilight shadows.'],
  ['Prism Spot', 'Spots', 'spot', 3, 'e8edff', 'A clean white spotlight brings the foreground into focus.'],
  ['Garden Sun', 'Pond', 'pond', 3, 'fff6d2', 'Full outdoor light for lilies and other sun lovers.'],
  ['Stone Lantern', 'Pond', 'pond', 2, 'ffbc78', 'A soft amber reflection dances on the pond.'],
  ['Pond Moon', 'Pond', 'pond', 1, 'a8cdff', 'A quiet silvery glimmer between the lily pads.']
].map(([name, group, shape, intensity, color, description]) => ({
  id: slug(name), name, group, shape, intensity, color: '#' + color, description, water: 'both'
}))

const assortment = (group, water, rows) => rows.map(([name, color, description, shape, light = 1]) => ({
  id: slug(name), name, group, water, shape, light, color: '#' + color, description
}))

export const substrates = [
  ...assortment('Sands', 'both', [
    ['River Sand', 'd8b98c', 'Soft warm grains suit bottom-dwelling fish.'],
    ['Snow Sand', 'eee8d8', 'A bright neutral bed reflects light into the leaves.'],
    ['Midnight Sand', '34383e', 'Deep charcoal grains make neon colors stand out.'],
    ['Sunset Sand', 'd39068', 'Soft copper tones echo a sandstone riverbank.'],
    ['Champagne Sand', 'e5c995', 'Golden cream grains for sunlit shallows.'],
    ['Ash Sand', '918985', 'A neutral gray bed keeps attention on the plants.']
  ]),
  ...assortment('Gravel', 'both', [
    ['River Gravel', '99816a', 'Rounded brown and tan pebbles soften the shoreline.'],
    ['Granite Chips', '7c8088', 'Fine gray pebbles sit well beside angular rocks.'],
    ['Jade Gravel', '759481', 'A muted green mineral bed for dark driftwood.'],
    ['Onyx Gravel', '41404b', 'Polished charcoal pebbles hold a subtle sheen.'],
    ['Rose Gravel', 'd79e91', 'Muted rose tones complement red and gold fish.'],
    ['Ivory Pebbles', 'dfd6be', 'Pale smooth stones brighten a shaded garden.']
  ]),
  ...assortment('Soil', 'fresh', [
    ['Volcanic Soil', '41302c', 'Porous dark grains anchor fine roots.'],
    ['Amazon Soil', '674538', 'Rich cocoa-colored soil for bright aquatic gardens.'],
    ['Clay Bed', 'a85f43', 'Warm terra-cotta grains for rooted plants.'],
    ['Forest Loam', '534637', 'Dark earthy tones create the feel of a woodland pool.']
  ]),
  ...assortment('Rubble', 'salt', [
    ['Crushed Coral', 'e3d0b0', 'Small ivory fragments for a marine reef.'],
    ['Aragonite', 'fff0d5', 'Fine carbonate grains evoke a tropical lagoon.'],
    ['Shell Hash', 'c9b9aa', 'Varied pale shell fragments recall a sheltered bay.'],
    ['Reef Rubble', 'a29398', 'Muted lilac stone for a rocky reef slope.']
  ])
]

export const plants = [
  ...assortment('Carpets', 'fresh', [
    ['Dwarf Hairgrass', '71b849', 'A fine bright lawn for the foreground.', 'grass', 3],
    ['Monte Carlo', '72c759', 'Rounded green cushions creep along the sand.', 'moss', 2],
    ['Dwarf Baby Tears', '88d34e', 'A miniature carpet of tiny lime leaves.', 'moss', 3],
    ['Dwarf Sagittaria', '82bd42', 'Short grass-like tufts spread across the foreground.', 'grass', 2],
    ['Micro Sword', '55a638', 'A thick grassy meadow with narrow blades.', 'grass', 2],
    ['Marsilea', '55904b', 'Little clover-like cushions fill spaces near rocks.', 'moss', 2],
    ['Staurogyne Repens', '569432', 'A low cluster of bright broad leaves.', 'broad', 2]
  ]),
  ...assortment('Mosses & ferns', 'fresh', [
    ['Java Moss', '417c3a', 'A soft shelter for fry and tiny shrimp.', 'moss'],
    ['Christmas Moss', '276c3d', 'Dark branching fronds soften the edge of hardscape.', 'moss'],
    ['Flame Moss', '497f28', 'Upright moss forms a luminous green crest.', 'moss', 2],
    ['Weeping Moss', '347c48', 'Drooping shoots form mossy cascades.', 'moss', 2],
    ['Marimo Ball', '387335', 'A fuzzy green algae ball for a quiet corner.', 'moss'],
    ['Java Fern', '3d853d', 'Broad fern fronds thrive under soft light.', 'fern'],
    ['Windelov Fern', '59ae57', 'Frilly leaf tips create a miniature canopy.', 'fern'],
    ['African Water Fern', '2e7747', 'Deep green cut leaves sway around shaded rocks.', 'fern', 2],
    ['Water Sprite', '7abe43', 'Airy lacy foliage shelters little schooling fish.', 'fern', 2]
  ]),
  ...assortment('Leafy plants', 'fresh', [
    ['Anubias Nana', '37783e', 'Sturdy oval leaves suit a shady piece of stone.', 'broad'],
    ['Anubias Coffeefolia', '51672c', 'Deeply rippled leaves open in dark olive shades.', 'broad'],
    ['Bucephalandra', '486559', 'Small glossy leaves glow blue-green in low light.', 'broad'],
    ['Amazon Sword', '55a348', 'Tall rosettes make a lush background centerpiece.', 'broad', 2],
    ['Red Flame Sword', 'a65e3c', 'Copper-red leaves create a warm focal point.', 'broad', 3],
    ['Green Crypt', '578636', 'Slow-growing rippled leaves tolerate dim corners.', 'broad'],
    ['Bronze Crypt', '956640', 'Bronze and olive foliage softens a piece of wood.', 'broad'],
    ['Jungle Vallisneria', '389d52', 'Long strap-like leaves frame the rear glass.', 'kelp', 2],
    ['Corkscrew Vallisneria', '5aaa44', 'Twisting ribbons make a soft curtain of green.', 'kelp', 2],
    ['Madagascar Lace Plant', '658948', 'Fine, open leaf veins create a delicate silhouette.', 'fern', 2]
  ]),
  ...assortment('Stems', 'fresh', [
    ['Rotala Rotundifolia', 'e77c5f', 'Blushing peach tips reward strong light.', 'stem', 3],
    ['Ludwigia Super Red', 'c6434b', 'Ruby red stems add dramatic vertical accents.', 'stem', 3],
    ['Scarlet Temple', '953960', 'Purple-red leaf undersides create deep contrast.', 'stem', 3],
    ['Moneywort', '84bf59', 'Small round leaves step up a bright green stem.', 'stem', 2],
    ['Pearlweed', '84c83d', 'Tiny paired leaves form a bushy green stand.', 'stem', 2],
    ['Hornwort', '498945', 'Soft bottlebrush stems offer cover for fry.', 'fern'],
    ['Water Wisteria', '68ad4e', 'Intricately cut leaves fill empty background space.', 'fern', 2],
    ['Cabomba', '6ab74e', 'Feathery green fans catch the light.', 'fern', 3],
    ['Anacharis', '3c924b', 'Dense whorls of leaves thrive in cooler water.', 'stem'],
    ['Golden Nesaea', 'edab40', 'Amber leaves glow next to a dark green bank.', 'stem', 3],
    ['Pogostemon Erectus', '9aca42', 'Bright needle-like foliage rises in narrow spires.', 'stem', 3],
    ['Brazilian Pennywort', '6ca445', 'Rounded leaves step upward on long trailing stems.', 'stem', 2]
  ]),
  ...assortment('Lilies & marginals', 'fresh', [
    ['White Water Lily', '4c9654', 'Broad floating pads make shade for pond fish.', 'lily', 3],
    ['Red Tiger Lotus', 'ad5251', 'Wine-red lily leaves bring a splash of color.', 'lily', 2],
    ['Banana Lily', '98be51', 'Small heart-shaped pads float above winding stems.', 'lily', 2],
    ['Dwarf Water Lily', '67904c', 'Compact pads form a little surface canopy.', 'lily', 2],
    ['Sweet Flag', '839a3c', 'A clump of narrow upright leaves along a shallow edge.', 'grass', 2],
    ['Water Onion', '3a8743', 'Long slender leaves arc out of a central bulb.', 'kelp', 2]
  ]),
  ...assortment('Macroalgae', 'salt', [
    ['Sea Lettuce', '66bd49', 'Ruffled sheets of bright green marine algae.', 'broad', 2],
    ['Dragon’s Breath', 'dc413a', 'Scarlet fronds form the outline of curling flames.', 'kelp', 3],
    ['Red Gracilaria', 'b93752', 'A burgundy branching thicket for a marine garden.', 'fern', 2],
    ['Halimeda', '789f55', 'Stacks of green mineralized segments grow in clusters.', 'stem', 2],
    ['Feather Caulerpa', '319355', 'Dense leafy plumes form a soft green backdrop.', 'fern', 2],
    ['Mermaid’s Fan', '4a955a', 'Rounded fans of algae rise from the sand.', 'fan', 2],
    ['Oarweed', '8b8236', 'Broad olive ribbons evoke a coastal kelp forest.', 'kelp', 3]
  ]),
  ...assortment('Corals & anemones', 'salt', [
    ['Sunset Sea Fan', 'ea714c', 'An orange lattice catches light and current.', 'fan', 2],
    ['Violet Gorgonian', 'a574d1', 'A purple fan reaches over the reef.', 'fan', 2],
    ['Pink Birdsnest', 'fa8aaf', 'Fine pink branches interlock in delicate clusters.', 'coral', 3],
    ['Blue Staghorn', '688bf1', 'Blue-tipped fingers branch upward toward bright light.', 'coral', 3],
    ['Lime Acropora', '86e963', 'A brilliant green thicket for the top of the reef.', 'coral', 3],
    ['Fire Coral', 'ffa437', 'Golden orange fingers mark a sunny reef crest.', 'coral', 3],
    ['Frogspawn Coral', '88d8a7', 'Green-tipped lobes drift softly in the current.', 'anemone', 2],
    ['Torch Coral', 'efba43', 'Long golden tentacles sway above a coral base.', 'anemone', 2],
    ['Rose Bubble Anemone', 'fd6688', 'Rosy tips make a vibrant resting spot for clownfish.', 'anemone', 3],
    ['Violet Carpet Anemone', 'b278e8', 'A dense purple carpet spreads over the sand.', 'anemone', 3],
    ['Green Star Polyps', '4ad969', 'Neon green polyps form a soft mat on rock.', 'grass', 2],
    ['Mushroom Coral', '7184d8', 'A violet colony for shaded reef shelves.', 'moss']
  ])
]

export const decor = [
  ...assortment('Stone', 'both', [
    ['Custom Rock', '8d8273', 'A stone you can shape, carve and recolor in the rock sculptor.', 'rock'],
    ['Seiryu Stone', '717b86', 'Cool gray ridges suggest a miniature mountain range.', 'rock'],
    ['Dragon Stone', 'b58151', 'Jagged ochre rock with a weathered surface.', 'rock'],
    ['Lava Rock', '6a3830', 'Dark red volcanic stone anchors a bright green bank.', 'rock'],
    ['Black Basalt', '3e444a', 'Charcoal stone with a dramatic broken silhouette.', 'rock'],
    ['Rose Granite', 'cd9887', 'Warm pink flecks bring out golden fish colors.', 'rock'],
    ['Weathered Limestone', 'd1c4a5', 'Pale chalky stone evokes a sunlit reef ledge.', 'rock'],
    ['River Slate', '4d6071', 'A muted blue-gray outcrop for cool streams.', 'rock'],
    ['White Marble', 'e8e4d8', 'Pale rounded forms reflect the tank light.', 'rock'],
    ['Mossy Boulder', '657354', 'Olive tones soften this rough garden stone.', 'rock'],
    ['Reef Rock', '968696', 'Muted purple mineral colors suit a coastal setting.', 'rock']
  ]),
  ...assortment('Driftwood', 'both', [
    ['Spider Wood', 'b78150', 'Fine pale fingers reach out in every direction.', 'branch'],
    ['Mopani Wood', '6b3b23', 'A heavy twisting root in rich dark brown.', 'wood'],
    ['Manzanita Branch', '8d4d33', 'Red-brown limbs frame an open swimming lane.', 'branch'],
    ['Bogwood', '47302b', 'A dark fallen trunk suggests a slow forest stream.', 'wood'],
    ['Bleached Root', 'd7ba90', 'Pale sun-washed roots make a bright coastal scene.', 'wood'],
    ['Mangrove Root', '794630', 'A branching tangle creates shelter beside the bank.', 'branch'],
    ['Willow Snag', '8d6b54', 'Thin gray-brown limbs break up a straight shoreline.', 'branch'],
    ['Amber Log', 'ac692f', 'A warm honey-colored log rests low over the bed.', 'wood']
  ]),
  ...assortment('Caves & arches', 'both', [
    ['Slate Arch', '536273', 'An open stone bridge over a swimming lane.', 'arch'],
    ['Sandstone Arch', 'c69260', 'A warm natural gateway between sections of the tank.', 'arch'],
    ['Reef Arch', 'b29ca0', 'An open coral-stone passage for reef fish.', 'arch'],
    ['Basalt Arch', '444451', 'A charcoal span for a dramatic dark landscape.', 'arch'],
    ['Coconut Hide', '694433', 'A rounded brown shelter for smaller bottom dwellers.', 'cave'],
    ['Clay Cave', 'b66745', 'A terra-cotta den for a secretive catfish.', 'cave'],
    ['Lava Grotto', '5a4748', 'A deep shadowy cavity tucked beneath igneous rock.', 'cave'],
    ['Pebble Cave', '998f81', 'A subtle river-stone den for shy residents.', 'cave'],
    ['Coral Cave', 'e7d3b6', 'A pale cave offers cover beneath a reef ledge.', 'cave']
  ]),
  ...assortment('Minerals & shells', 'both', [
    ['Amethyst', 'a57dd2', 'A cluster of violet mineral points.', 'crystal'],
    ['Rose Quartz', 'ef9aaf', 'Translucent-looking pink crystal spires.', 'crystal'],
    ['Celestite', '92cbea', 'Pale blue crystals echo the water above.', 'crystal'],
    ['Citrine', 'efb443', 'Golden mineral points rise out of the sand.', 'crystal'],
    ['Milky Quartz', 'eee9d8', 'Soft ivory crystals brighten a dark corner.', 'crystal'],
    ['Pink Scallop', 'efa58d', 'A fan of rose-colored shell ridges.', 'shell'],
    ['Pearl Shell', 'fff3d8', 'A creamy shell with a softly curved edge.', 'shell'],
    ['Violet Scallop', 'bf9bce', 'A lilac seashell for a cool reef palette.', 'shell']
  ]),
  ...assortment('Garden & ruins', 'both', [
    ['Sunken Temple', 'b29d77', 'Weather-worn columns hint at a forgotten city.', 'ruin'],
    ['Marble Colonnade', 'eee3cd', 'Pale stone columns form a little underwater avenue.', 'ruin'],
    ['Lost Citadel', '646378', 'A dark broken structure for a moody deep tank.', 'ruin'],
    ['Garden Pagoda', '776457', 'A petite stone tower beside lily pads.', 'pagoda'],
    ['Vermilion Pagoda', 'b44a39', 'Red roofs nestle among green aquatic plants.', 'pagoda'],
    ['Jade Pavilion', '5b8b74', 'A green tower makes a quiet garden centerpiece.', 'pagoda']
  ])
]
