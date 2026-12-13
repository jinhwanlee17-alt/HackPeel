// Rounded game profiles, not real-world husbandry instructions. Dimensions
// represent grown fish. Never use the size of a juvenile to check capacity.
export const fish = []

// Name, adult cm, gallons, low °C, high °C, shoal, body, markings, pattern,
// observation, optional behavioral traits, shape override, swimming zone override.
function family(water, group, shape, zone, rows) {
  for (const [name, size, minGallons, minTemp, maxTemp, school, body, markings,
    pattern, description, tags = '', form = shape, level = zone] of rows) {
    const traits = tags.split(' ').filter(Boolean)
    // Small fish can school. Waste output grows much faster than length.
    const cost = (size * 0.35 + size ** 2 * 0.014 + size ** 3 * 0.0002)
      * (water === 'salt' ? 1.5 : 1) * (traits.includes('messy') ? 2.1 : 1)
    // Small reef fish can share a lot of open water above the rockwork.
    const territory = water === 'salt' && size <= 10 && !traits.includes('bully') ? .30 : .48
    const load = Math.min(Math.max(0.8, cost, minGallons * territory / school), minGallons * 0.96 / school)
    fish.push({
      id: name.toLowerCase().replaceAll("'", '').replace(/[^a-z0-9]+/g, '-'),
      name, group, size, water, minGallons, minTemp, maxTemp, school, shape: form,
      zone: level, pattern, description, color: '#' + body, accent: '#' + markings,
      pond: traits.includes('pond'), traits, load: Math.floor(load * 100) / 100
    })
  }
}

family('fresh', 'Rasboras', 'slim', 'middle', [
  ['Chili Rasbora', 2, 10, 23, 28, 8, 'fb4c35', '451f34', 'stripe', 'A ribbon of tiny red fish looks especially vivid against moss.'],
  ['Harlequin Rasbora', 5, 15, 22, 28, 6, 'ff9a63', '25283e', 'patches', 'A black wedge cuts across the copper flank of each schooling fish.'],
  ['Lambchop Rasbora', 3.5, 10, 23, 28, 8, 'fa762f', '302b35', 'patches', 'Look for the slim hook of black along its orange side.'],
  ['Glowlight Rasbora', 3, 10, 23, 28, 8, 'efbe8b', 'ff6e21', 'neon', 'A fine orange flare catches the light when the shoal turns.'],
  ['Phoenix Rasbora', 2, 10, 22, 28, 8, 'eb4542', '432e39', 'spots', 'This shy red miniature feels secure beneath floating leaves.'],
  ['Dwarf Rasbora', 2.5, 10, 22, 28, 8, 'e68d6b', '382d33', 'spots', 'Three dark freckles stand out on a translucent peach body.'],
  ['Exclamation Point Rasbora', 2, 10, 22, 27, 8, 'f1ad76', '403447', 'stripe', 'The tiny dark dash and dot inspired its punctuation nickname.'],
  ['Scissortail Rasbora', 13, 55, 22, 26, 6, 'c3d9d8', '293748', 'tail', 'A long open lane lets the forked tails flick like scissors.'],
  ['Brilliant Rasbora', 9, 30, 22, 27, 6, 'efc38b', '352e3e', 'stripe', 'A black racing stripe contrasts with bright red fins.'],
  ['Emerald Dwarf Rasbora', 2.5, 10, 20, 26, 8, 'f3af79', '298477', 'bars', 'Miniature blue-green bars shine between fine plant stems.']
])

family('fresh', 'Tetras', 'oval', 'middle', [
  ['Neon Tetra', 4, 15, 21, 26, 6, 'ec454e', '59eeff', 'neon', 'Its electric blue line flashes as the school changes direction.'],
  ['Cardinal Tetra', 5, 20, 24, 29, 8, 'ff3344', '0de3f3', 'neon', 'A full red belly distinguishes this warm-water shoaler from the neon.'],
  ['Green Neon Tetra', 3, 10, 24, 29, 8, '5da4a3', '9affdf', 'neon', 'The turquoise stripe glows in the shade of driftwood.', '', 'slim'],
  ['Ember Tetra', 2, 10, 22, 28, 8, 'fa761e', 'ffbb45', 'solid', 'A cloud of amber sparks among the stems of a planted tank.'],
  ['Black Neon Tetra', 4, 15, 23, 27, 6, '404257', 'ccffed', 'neon', 'A silver flash above a dark band makes a striking contrast.'],
  ['Glowlight Tetra', 4, 15, 23, 28, 6, 'f2caba', 'ff642d', 'neon', 'A thin copper line runs from its eye to the base of the tail.'],
  ['Rummy-nose Tetra', 5, 20, 24, 29, 8, 'd6ede8', 'e73135', 'patches', 'A tight school of ruby noses and striped tails loves open swimming space.'],
  ['Lemon Tetra', 5, 20, 23, 28, 6, 'f4e668', '362f38', 'tail', 'Golden fins and a red eye ring brighten a shaded aquarium.'],
  ['Congo Tetra', 8, 40, 23, 27, 6, '60b6d4', 'ffb158', 'neon', 'Rainbow scales and drifting fins reward a long, quiet aquarium.', 'flowing'],
  ['Black Skirt Tetra', 6, 20, 21, 27, 6, 'a9b7c2', '333347', 'bars', 'Keep this deep-bodied shoaler away from trailing fins.', 'nipper', 'deep'],
  ['Serpae Tetra', 5, 20, 22, 27, 8, 'ed5937', '36293a', 'patches', 'A lively red shoaler that may nip slow neighbors.', 'nipper'],
  ['Diamond Tetra', 6, 29, 23, 28, 6, 'b8bde4', 'f4fbff', 'spots', 'Glittering scales take on a violet tint beneath soft light.'],
  ['Bleeding Heart Tetra', 7, 29, 23, 28, 6, 'efb9aa', 'dc2840', 'spots', 'A crimson spot sits just behind the gill cover.', '', 'deep'],
  ['Buenos Aires Tetra', 7, 30, 18, 26, 8, 'c4d5ca', 'ed5849', 'tail', 'This powerful swimmer has a taste for tender plant shoots.', 'nipper'],
  ['Penguin Tetra', 6, 20, 22, 28, 6, 'e3d7b3', '242d42', 'stripe', 'It glides at a slight angle with a stripe running into the tail.'],
  ['Emperor Tetra', 5, 20, 23, 27, 6, '927bce', '33274d', 'stripe', 'A lilac sheen and forked dark tail stand out under low light.'],
  ['X-ray Tetra', 5, 15, 22, 28, 6, 'cddbb7', 'fac542', 'tail', 'Translucent flanks frame crisp yellow and black fins.'],
  ['Silver Tip Tetra', 5, 20, 22, 28, 8, 'd79250', 'fffadd', 'tail', 'Quick copper swimmers with ivory fin tips can chase long fins.', 'nipper'],
  ['Flame Tetra', 4, 15, 22, 28, 6, 'ff7350', '763a4c', 'bars', 'A scarlet back half glows softly against a dark planted bank.'],
  ['Black Phantom Tetra', 5, 20, 22, 28, 6, '827e9a', '26263e', 'patches', 'Males spread their smoky fins in harmless mock duels.']
])

family('fresh', 'Bettas & gouramis', 'oval', 'top', [
  ['Halfmoon Betta', 7, 5, 24, 28, 1, '2776d7', 'bd3d89', 'tail', 'A sweeping fan tail needs gentle water and room away from rivals.', 'betta solo flowing', 'betta'],
  ['Crowntail Betta', 7, 5, 24, 28, 1, 'ab2443', 'ff5050', 'tail', 'Its trailing red fins look best in a still, leafy corner.', 'betta solo flowing', 'betta'],
  ['Koi Plakat Betta', 6, 5, 24, 28, 1, 'fff1df', 'eb522b', 'koi', 'Orange marbling and shorter fins give this betta a koi-like look.', 'betta solo'],
  ['Wild Crescent Betta', 6, 10, 24, 28, 1, '225565', '26dccc', 'spots', 'Iridescent blue flecks show up in a dim blackwater scene.', 'betta solo'],
  ['Honey Gourami', 5, 10, 23, 28, 1, 'f8ba35', 'e16c2a', 'tail', 'This gentle golden explorer feels at home under a leafy canopy.', 'labyrinth'],
  ['Dwarf Gourami', 8, 15, 24, 28, 1, 'ec6849', '4bcde4', 'bars', 'Alternating blue and orange bars shine near the surface.', 'labyrinth solo'],
  ['Pearl Gourami', 12, 30, 24, 28, 1, 'bc8670', 'fff4d1', 'spots', 'Fine ivory pearls cover the body and long fins.', 'labyrinth flowing'],
  ['Sparkling Gourami', 4, 10, 24, 28, 3, '917356', '6affeb', 'spots', 'A tiny fish with speckled scales and a surprising croaking call.', 'labyrinth'],
  ['Moonlight Gourami', 14, 40, 25, 29, 1, 'b6deda', 'f3ffea', 'solid', 'Its silvery profile reflects the softest aquarium light.', 'labyrinth flowing'],
  ['Three Spot Gourami', 13, 40, 23, 28, 1, '64a2cd', '273c6d', 'spots', 'The eye counts as the third spot on this assertive blue fish.', 'labyrinth solo bully'],
  ['Paradise Fish', 10, 20, 18, 26, 1, 'ff7050', '2e799a', 'bars', 'A fiercely territorial fish with long bright tail streamers.', 'labyrinth solo bully flowing', 'betta'],
  ['Giant Gourami', 65, 500, 22, 29, 1, 'f6dabe', 'dc9172', 'solid', 'This enormous surface breather needs a hall-sized display.', 'labyrinth solo messy', 'deep']
])

family('fresh', 'Livebearers', 'slim', 'top', [
  ['Fancy Guppy', 5, 10, 22, 28, 3, '6da9cf', 'ff7a36', 'tail', 'Its broad orange tail billows in a gentle current.', 'flowing'],
  ['Mosaic Guppy', 5, 10, 22, 28, 3, '2c507c', '50ebcd', 'spots', 'Turquoise highlights decorate a dark blue veil tail.', 'flowing'],
  ['Endler\'s Livebearer', 3, 10, 23, 28, 5, '5bdcc4', 'ff7035', 'patches', 'Tiny splashes of green and orange zip under the surface.'],
  ['Sunset Platy', 6, 15, 21, 26, 4, 'ffbe2c', 'ea4830', 'tail', 'Yellow fades to tangerine toward the tail of this easygoing grazer.', '', 'oval', 'middle'],
  ['Wagtail Platy', 6, 15, 21, 26, 4, 'f86032', '26243b', 'tail', 'Velvety black fins outline a bright red body.', '', 'oval', 'middle'],
  ['Green Swordtail', 13, 30, 22, 27, 4, '8ab48a', 'cf5b3d', 'stripe', 'A pointed tail trails this energetic swimmer through open water.'],
  ['Red Swordtail', 13, 30, 22, 27, 4, 'fe5831', '912845', 'tail', 'Its scarlet color stands out against long green leaves.'],
  ['Black Molly', 10, 29, 23, 28, 4, '343141', '706381', 'solid', 'A velvet-dark grazer with a broad dorsal fin.', '', 'oval'],
  ['Dalmatian Molly', 10, 29, 23, 28, 4, 'f9f4e9', '26253d', 'spots', 'Every speckled molly wears a different arrangement of ink spots.', '', 'oval'],
  ['Sailfin Molly', 15, 55, 23, 28, 4, 'dfca88', '4a8580', 'spots', 'A tall spotted dorsal fin opens like a sail in warm water.', '', 'deep'],
  ['Least Killifish', 3, 10, 19, 26, 6, 'd3b484', '463835', 'stripe', 'Despite the name, this tiny marsh native bears live young.', 'pond']
])

family('fresh', 'Danios & minnows', 'slim', 'top', [
  ['Celestial Pearl Danio', 2.5, 10, 20, 26, 8, '486990', 'ffecaa', 'spots', 'Also called the galaxy rasbora, this spotted miniature loves dense stems.'],
  ['Zebra Danio', 5, 15, 18, 26, 6, 'decf99', '344880', 'stripe', 'Restless striped racers thrive in a long swimming lane.', 'pond'],
  ['Leopard Danio', 5, 15, 18, 26, 6, 'f1d275', '3b4056', 'spots', 'Dark rosettes cover this spotted cousin of the zebra danio.', 'pond'],
  ['Pearl Danio', 6, 20, 19, 26, 6, 'a2ccd5', 'ef9a8c', 'neon', 'A pearly sheen changes from pink to blue with every turn.', 'pond'],
  ['Giant Danio', 11, 55, 21, 27, 6, '41a4ce', 'f7bb42', 'stripe', 'Long gold stripes accent its fast, athletic swimming style.'],
  ['White Cloud Mountain Minnow', 4, 10, 16, 23, 8, '908b76', 'ffdda7', 'neon', 'A cool-water shoaler with bright red fins for small ponds.', 'pond'],
  ['Golden White Cloud Minnow', 4, 10, 16, 23, 8, 'f9cc56', 'eb7057', 'tail', 'Golden scales catch the sun in a cool planted pond.', 'pond'],
  ['Rosy Red Minnow', 8, 20, 15, 25, 6, 'fac195', 'f08d73', 'solid', 'A hardy peach-colored minnow that gathers around shoreline plants.', 'pond'],
  ['Japanese Ricefish', 4, 10, 16, 27, 6, 'f0c66f', 'fff6cc', 'solid', 'Also known as medaka, these little fish shine when viewed from above.', 'pond'],
  ['Clown Killifish', 4, 10, 22, 27, 6, 'fce6a5', '382c38', 'bars', 'Black bands and a rocket-shaped tail hover beneath the surface.'],
  ['Golden Wonder Killifish', 10, 20, 22, 28, 1, 'dbb549', 'c76736', 'spots', 'A surface hunter with a surprisingly wide mouth.', 'hunter']
])

family('fresh', 'Barbs & rainbowfish', 'oval', 'middle', [
  ['Cherry Barb', 5, 20, 22, 27, 6, 'e84443', '81273a', 'stripe', 'A red shoaler that likes a shaded patch to retreat into.'],
  ['Tiger Barb', 7, 29, 22, 27, 8, 'f2b455', '322543', 'bars', 'Bold bands and busy fins make these fast nippers unmistakable.', 'nipper'],
  ['Green Tiger Barb', 7, 29, 22, 27, 8, '296861', 'ed722e', 'tail', 'Emerald scales flash as this spirited shoal jostles for position.', 'nipper'],
  ['Rosy Barb', 10, 30, 17, 25, 6, 'f48572', '4b3945', 'spots', 'A lively cool-water fish with a metallic pink blush.', 'pond nipper'],
  ['Gold Barb', 7, 20, 18, 25, 6, 'ffcb43', '54453e', 'patches', 'A peaceful golden shoal stands out against dark gravel.', 'pond'],
  ['Denison Barb', 15, 75, 19, 26, 6, 'c1c69e', 'ff4542', 'stripe', 'A scarlet racing stripe marks this fast river swimmer.', '', 'shark'],
  ['Odessa Barb', 6, 20, 18, 26, 8, 'b5b6a9', 'e44348', 'stripe', 'Males display a broad red stripe when courting.'],
  ['Boesemani Rainbowfish', 12, 55, 24, 28, 6, '4a91d6', 'ffae22', 'patches', 'The front half is cool blue and the rear glows sunset orange.', '', 'deep'],
  ['Dwarf Neon Rainbowfish', 7, 29, 23, 28, 6, '61cae9', 'ef5247', 'tail', 'Scarlet fins frame a bright turquoise body.'],
  ['Turquoise Rainbowfish', 12, 55, 23, 28, 6, '35bec1', '1e6899', 'stripe', 'Electric blue scales brighten during morning displays.'],
  ['Red Rainbowfish', 14, 55, 24, 29, 6, 'ed5947', 'ffc277', 'spots', 'Mature males develop a deep red body with silver flecks.', '', 'deep'],
  ['Threadfin Rainbowfish', 5, 20, 24, 28, 8, '74b9c1', 'e57a58', 'tail', 'Long delicate fins call for peaceful neighbors.', 'flowing', 'slim'],
  ['Forktail Blue-eye', 5, 20, 23, 27, 8, '97d4dc', 'ffdb37', 'tail', 'Yellow wing-like fins flutter beside brilliant blue eyes.', '', 'slim']
])

family('fresh', 'Catfish & plecos', 'bottom', 'bottom', [
  ['Panda Cory', 5, 20, 20, 26, 6, 'eed7b2', '272436', 'patches', 'A dark eye mask gives this social sand-sifter its name.'],
  ['Peppered Cory', 7, 20, 18, 25, 6, 'b5b5a4', '4c5347', 'spots', 'Mottled flanks help this cool-water catfish blend into stone.'],
  ['Bronze Cory', 7, 20, 22, 28, 6, 'b68d60', '4d6862', 'patches', 'A green-bronze sheen ripples over its armored sides.'],
  ['Albino Cory', 7, 20, 22, 28, 6, 'ffe2c9', 'f5ac98', 'solid', 'A pale pink variety of the ever-busy bronze cory.'],
  ['Pygmy Cory', 3, 10, 22, 27, 8, 'd2c69d', '453e48', 'stripe', 'These tiny catfish often hover in midwater together.', '', 'bottom', 'middle'],
  ['Sterbai Cory', 7, 29, 24, 29, 6, '534a4a', 'ffe5b8', 'spots', 'Warm-water corydoras with ivory dots and amber fins.'],
  ['Julii Cory', 6, 20, 22, 26, 6, 'ece2c8', '413c44', 'spots', 'Small dark spots trace a delicate pattern across its head.'],
  ['Otocinclus', 4, 15, 22, 27, 6, 'cdb996', '423533', 'stripe', 'This tiny algae grazer rests on the broadest leaves.'],
  ['Bristlenose Pleco', 13, 29, 22, 28, 1, '635044', 'ead59d', 'spots', 'A wood-loving grazer with a bristling snout.'],
  ['Clown Pleco', 10, 20, 23, 28, 1, '593d37', 'ffbd71', 'bands', 'Orange hoops mark a small catfish that rasps driftwood.'],
  ['Zebra Pleco', 9, 29, 26, 30, 1, 'faf4de', '232333', 'bars', 'Sharp black bars stand out on this warm-water cave dweller.'],
  ['Common Pleco', 50, 200, 22, 28, 1, '635542', 'b69e61', 'spots', 'A giant armored catfish needs exceptional filtration.', 'messy'],
  ['Glass Catfish', 8, 30, 23, 27, 6, 'aedada', 'f6ffe3', 'stripe', 'A transparent shoal hovers together facing the current.', '', 'slim', 'middle']
])

family('fresh', 'Loaches & sharks', 'long', 'bottom', [
  ['Kuhli Loach', 10, 20, 24, 29, 6, 'ffb54b', '48343d', 'bands', 'This striped noodle winds through loose sand and roots.'],
  ['Clown Loach', 30, 180, 25, 30, 5, 'ff8c27', '252537', 'bars', 'Large playful loaches with three black bands need a long tank.', '', 'bottom'],
  ['Dojo Loach', 25, 75, 16, 24, 3, '9f8461', '584938', 'spots', 'Also called a weather loach, it stirs the shallows of cool ponds.', 'pond'],
  ['Golden Dojo Loach', 25, 75, 16, 24, 3, 'ffe69c', 'f5af55', 'solid', 'A golden whiskered scavenger for broad stretches of sand.', 'pond'],
  ['Reticulated Hillstream Loach', 6, 20, 18, 24, 3, '524637', 'f2cb7e', 'spots', 'A flattened belly grips smooth stones in strong current.', '', 'ray'],
  ['Yoyo Loach', 14, 55, 24, 28, 5, 'e5dac2', '473742', 'bars', 'Its lively group explores every crevice for food.', '', 'bottom'],
  ['Red Tail Black Shark', 15, 55, 22, 27, 1, '212339', 'ff413b', 'tail', 'This solitary territory holder defends caves against other sharks.', 'solo shark bully', 'shark'],
  ['Rainbow Shark', 15, 55, 23, 28, 1, '525165', 'ef5338', 'tail', 'Bright fins flag an assertive patrol along the bottom.', 'solo shark bully', 'shark'],
  ['Bala Shark', 35, 250, 22, 28, 5, 'd0d9da', '303544', 'tail', 'A silver, shark-shaped minnow needs a huge open runway.', '', 'shark', 'middle']
])

family('fresh', 'Cichlids', 'deep', 'middle', [
  ['Silver Angelfish', 15, 40, 24, 29, 1, 'd6e4e9', '31343f', 'bars', 'Tall silver fins glide between long leaves and over tiny prey.', 'flowing hunter', 'angel'],
  ['Koi Angelfish', 15, 40, 24, 29, 1, 'fff1d9', 'ff8042', 'koi', 'Marbled orange and black patches mark this tall cichlid.', 'flowing hunter', 'angel'],
  ['Blue Diamond Discus', 18, 75, 27, 30, 5, '5dccfa', '2f98c9', 'solid', 'A round sky-blue silhouette for a very warm, peaceful display.', 'gentle'],
  ['Red Turquoise Discus', 18, 75, 27, 30, 5, 'e76145', '4ed8e8', 'bars', 'Rippling turquoise bars trace a red disc-shaped body.', 'gentle'],
  ['German Blue Ram', 6, 20, 26, 30, 1, 'f8c246', '23bddd', 'spots', 'This warm-water dwarf sparkles blue above the sand.', '', 'oval', 'bottom'],
  ['Bolivian Ram', 8, 29, 22, 27, 1, 'f0c371', '342b39', 'patches', 'A mild dwarf cichlid searches the sand for morsels.', '', 'oval', 'bottom'],
  ['Cockatoo Dwarf Cichlid', 8, 20, 23, 28, 1, 'd8b260', 'ee5e2c', 'tail', 'Flame-colored fins rise like a crest outside its shelter.', '', 'oval', 'bottom'],
  ['Kribensis', 10, 29, 23, 28, 1, 'e0b582', 'b23d68', 'patches', 'A burgundy belly and gold fins brighten a cave entrance.', '', 'oval', 'bottom'],
  ['Electric Yellow Lab', 12, 55, 23, 28, 4, 'ffdc2d', '262b3f', 'tail', 'A golden Malawi rock dweller that needs other robust cichlids.', 'mbuna'],
  ['Demasoni Cichlid', 9, 75, 24, 28, 12, '2371cd', '191c58', 'bars', 'Keep a large group of these feisty blue rock grazers.', 'mbuna'],
  ['Red Zebra Cichlid', 13, 55, 24, 28, 4, 'ff8850', 'da5635', 'bars', 'This orange rock dweller guards a patch of stone.', 'mbuna'],
  ['Convict Cichlid', 13, 30, 22, 28, 1, 'bcc4d0', '272b41', 'bars', 'A striped cave defender that is safest in its own display.', 'exclusive pair'],
  ['Blue Acara', 16, 40, 22, 28, 1, '3da7d6', 'b6fffd', 'spots', 'A medium blue cichlid that may swallow tiny companions.', 'hunter'],
  ['Firemouth Cichlid', 15, 40, 23, 28, 1, '8eb9c2', 'f15d3b', 'patches', 'It fans a crimson throat to defend its territory.', 'bully'],
  ['Jack Dempsey', 25, 75, 23, 28, 1, '303747', '61dbc8', 'spots', 'Turquoise speckles adorn an assertive, powerful hunter.', 'hunter bully solo'],
  ['Oscar', 35, 125, 23, 28, 1, '35313e', 'fc682e', 'patches', 'A large intelligent predator that rearranges its surroundings.', 'hunter bully solo messy'],
  ['Albino Tiger Oscar', 35, 125, 23, 28, 1, 'fff0d8', 'fd7442', 'bars', 'A pale orange-striped giant with a large appetite.', 'hunter bully solo messy']
])

family('fresh', 'River giants', 'long', 'middle', [
  ['Silver Arowana', 90, 500, 24, 29, 1, 'bbd3df', 'ffd8a2', 'solid', 'This huge surface predator needs room to turn and a secure lid.', 'solo hunter messy', 'long', 'top'],
  ['Saratoga Arowana', 75, 500, 24, 29, 1, 'b3a586', 'f88b63', 'spots', 'A solitary armored surface hunter with copper spots.', 'solo exclusive hunter', 'long', 'top'],
  ['Senegal Bichir', 35, 90, 24, 28, 1, '958a67', '63513e', 'solid', 'A prehistoric-looking ambush hunter that searches near the floor.', 'hunter', 'long', 'bottom'],
  ['Black Ghost Knifefish', 48, 180, 24, 28, 1, '252534', 'f8f0dc', 'tail', 'A dark nocturnal hunter retreats into deep shade by day.', 'solo hunter'],
  ['Motoro Stingray', 60, 500, 25, 29, 1, '8b6548', 'f2ad59', 'spots', 'A broad, spotted predator glides across open fine sand.', 'hunter messy', 'ray', 'bottom'],
  ['Peacock Bass', 70, 500, 25, 29, 1, 'acbf65', '263d3a', 'bars', 'An enormous ambush hunter with an eye spot on its tail.', 'solo hunter bully messy', 'oval'],
  ['Fahaka Puffer', 42, 125, 24, 28, 1, 'd5a341', '664b2f', 'stripe', 'A powerful beak makes this puffer a strictly solitary resident.', 'solo exclusive hunter', 'puffer']
])

family('fresh', 'Goldfish & koi', 'goldfish', 'middle', [
  ['Fantail Goldfish', 18, 30, 18, 24, 1, 'ff8621', 'ffe5a6', 'tail', 'A twin fan tail sways behind a rounded orange body.', 'pond flowing messy fancy'],
  ['Black Moor Goldfish', 18, 30, 18, 24, 1, '312d36', '796356', 'solid', 'A slow, dark telescope-eye goldfish prefers gentle tankmates.', 'flowing messy fancy'],
  ['Red Cap Oranda', 20, 30, 18, 24, 1, 'fff5dd', 'fc4329', 'patches', 'A brilliant red cap stands out against creamy white fins.', 'flowing messy fancy'],
  ['Ranchu Goldfish', 17, 30, 18, 24, 1, 'ffc167', 'f95832', 'patches', 'A soft curved back gives this slow swimmer a distinctive profile.', 'flowing messy fancy'],
  ['Ryukin Goldfish', 20, 30, 18, 24, 1, 'fa692c', 'fff6da', 'patches', 'High shoulders give this double-tailed goldfish a deep silhouette.', 'pond flowing messy fancy'],
  ['Comet Goldfish', 30, 75, 12, 24, 1, 'ff7b1e', 'ffe8b1', 'tail', 'A fast, graceful single tail trails through open pond water.', 'pond messy swift', 'oval'],
  ['Sarasa Comet', 30, 75, 12, 24, 1, 'fff7de', 'f45430', 'patches', 'Tomato-red saddles make this comet easy to spot from above.', 'pond messy swift', 'oval'],
  ['Shubunkin Goldfish', 33, 75, 12, 24, 1, 'bfd6e8', 'ff793b', 'koi', 'Calico patches scatter across a pale blue pond fish.', 'pond messy swift', 'oval'],
  ['Kohaku Koi', 70, 1000, 12, 26, 3, 'fff6e3', 'ed3f21', 'patches', 'Bold red islands float across a snow-white back.', 'pond messy koi', 'oval'],
  ['Showa Koi', 75, 1000, 12, 26, 3, 'fff0dd', 'ff5329', 'koi', 'Sweeping black marks break up a red and white pattern.', 'pond messy koi', 'oval'],
  ['Yamabuki Ogon Koi', 75, 1000, 12, 26, 3, 'ffca26', 'fff498', 'solid', 'A single metallic gold color glows through deep pond water.', 'pond messy koi', 'oval'],
  ['Asagi Koi', 70, 1000, 12, 26, 3, '7998b8', 'fb6f3d', 'tail', 'Slate-blue scales contrast with a warm orange edge.', 'pond messy koi', 'oval'],
  ['Butterfly Koi', 75, 1000, 12, 26, 3, 'fff5d3', 'eebf5c', 'tail', 'Long pale fins float like ribbons among water lilies.', 'pond messy koi flowing', 'goldfish']
])

family('salt', 'Clownfish & damsels', 'oval', 'middle', [
  ['Ocellaris Clownfish', 9, 20, 24, 28, 1, 'ff7b13', 'fff8eb', 'bands', 'A pair can adopt a sheltered corner as their own patch of reef.', 'clown pair'],
  ['Percula Clownfish', 8, 20, 24, 28, 1, 'ff9425', 'fffbea', 'bands', 'Black-edged ivory bands break up a bright orange body.', 'clown pair'],
  ['Black Ocellaris Clownfish', 9, 20, 24, 28, 1, '222231', 'fff8ee', 'bands', 'Crisp white rings make a striking contrast with charcoal scales.', 'clown pair'],
  ['Maroon Clownfish', 15, 40, 24, 28, 1, 'a82f3b', 'ffdd8b', 'bands', 'A large, fiercely protective clown with golden bands.', 'clown pair bully'],
  ['Tomato Clownfish', 13, 30, 24, 28, 1, 'ff4e24', 'fff8e8', 'bands', 'A hardy red reef dweller that defends its home vigorously.', 'clown pair bully'],
  ['Pink Skunk Clownfish', 10, 29, 24, 28, 1, 'ffa58f', 'fffbea', 'stripe', 'A pale dorsal line runs over a soft pink body.', 'clown pair'],
  ['Clarkii Clownfish', 14, 30, 24, 28, 1, '6f442e', 'fff8da', 'bands', 'An assertive clownfish with golden fins and broad white bands.', 'clown pair bully'],
  ['Blue Green Chromis', 9, 55, 24, 28, 5, '42d7cd', '5bb0e1', 'solid', 'Mint and blue flashes sweep over reef branches in a group.'],
  ['Blue Reef Chromis', 12, 75, 24, 28, 5, '2865cb', '49ccff', 'neon', 'Caribbean blue shoalers hover above coral outcrops.'],
  ['Yellowtail Damselfish', 7, 29, 24, 28, 1, '294afa', 'ffdc29', 'tail', 'A bright yellow tail marks a bold little territory holder.', 'solo bully'],
  ['Azure Damselfish', 7, 29, 24, 28, 1, '0075fa', 'ffd736', 'patches', 'A deep blue back and golden belly brighten the rockwork.', 'solo bully'],
  ['Three Stripe Damselfish', 9, 30, 24, 28, 1, 'fffefa', '2d303d', 'bars', 'Three broad black bars announce this pugnacious reef fish.', 'solo bully'],
  ['Domino Damselfish', 14, 55, 24, 28, 1, '252434', 'fffeeb', 'spots', 'Pale spots decorate a dark, assertive defender of rock ledges.', 'solo bully']
])

family('salt', 'Gobies & blennies', 'bottom', 'bottom', [
  ['Yellow Watchman Goby', 9, 20, 24, 28, 1, 'ffdc24', '50dcfd', 'spots', 'A golden lookout guards the entrance to a sandy burrow.', 'solo'],
  ['Diamond Watchman Goby', 15, 55, 24, 28, 1, 'f4edde', 'f08f33', 'spots', 'Rust-colored diamonds mark a busy sifter of open sand.', 'solo'],
  ['Orange Stripe Prawn Goby', 11, 29, 24, 28, 1, 'ffeedd', 'ed6a28', 'bands', 'Orange bands frame watchful eyes above a sheltered burrow.', 'solo'],
  ['Yellow Clown Goby', 4, 10, 24, 28, 1, 'ffdf22', 'ffb024', 'solid', 'This tiny lemon drop perches on coral branches.', 'gentle'],
  ['Green Clown Goby', 4, 10, 24, 28, 1, '71bf75', 'ea9557', 'bars', 'Pink markings trace the cheeks of a little green percher.', 'gentle'],
  ['Neon Goby', 5, 10, 24, 28, 1, '242843', '49dfff', 'neon', 'A blue racing stripe signals a tiny reef cleaner.', '', 'slim'],
  ['Hector\'s Goby', 7, 20, 24, 28, 1, '495366', 'fcd742', 'stripe', 'Thin yellow lines run the length of a peaceful sand browser.', 'gentle', 'slim'],
  ['Firefish Goby', 8, 20, 24, 28, 1, 'fff6d8', 'fc4e2b', 'tail', 'A white head fades to a flame-red tail above a safe retreat.', 'solo gentle', 'slim', 'middle'],
  ['Purple Firefish', 9, 20, 24, 28, 1, 'f8e7ff', 'a443b5', 'tail', 'A violet-edged tail darts into shelter at the slightest scare.', 'solo gentle', 'slim', 'middle'],
  ['Tailspot Blenny', 6, 10, 24, 28, 1, 'cb9961', '363351', 'tail', 'A small dark spot sits at the tail of this curious grazer.', 'solo'],
  ['Bicolor Blenny', 11, 29, 24, 28, 1, '574b85', 'f3a83e', 'tail', 'Purple gives way to honey yellow halfway down the body.', 'solo'],
  ['Lawnmower Blenny', 14, 55, 24, 28, 1, 'b9ae89', '5d5347', 'patches', 'Mottled colors disguise an enthusiastic algae browser.', 'solo'],
  ['Midas Blenny', 13, 30, 24, 28, 1, 'ffbc3b', 'ffc98a', 'solid', 'It rises like a golden ribbon from a favorite crevice.', 'solo', 'long', 'middle'],
  ['Mandarin Dragonet', 8, 75, 24, 28, 1, '12a3be', 'ff712e', 'patches', 'Intricate blue and orange swirls hide a specialist microfauna hunter.', 'gentle solo'],
  ['Scooter Dragonet', 8, 55, 24, 28, 1, 'ceb9a4', '7c483b', 'spots', 'A mottled bottom hunter inches along in search of tiny prey.', 'gentle solo']
])

family('salt', 'Tangs & rabbitfish', 'deep', 'middle', [
  ['Blue Tang', 30, 180, 24, 28, 1, '2150f8', 'ffdf28', 'tail', 'A cobalt surgeonfish with a yellow tail needs a long swimming lane.', 'tang solo'],
  ['Yellow Tang', 20, 100, 24, 28, 1, 'ffe21e', 'fff184', 'solid', 'A sunny round grazer patrols the reef for fresh algae.', 'tang solo'],
  ['Purple Tang', 24, 125, 24, 28, 1, '493bc8', 'ffd62a', 'tail', 'A golden tail trails a rich purple body on territorial patrol.', 'tang solo'],
  ['Powder Blue Tang', 23, 125, 24, 28, 1, '69baf4', '322841', 'patches', 'A black mask contrasts with pastel blue sides and pale fins.', 'tang solo'],
  ['Powder Brown Tang', 21, 125, 24, 28, 1, '846652', 'ffae30', 'tail', 'An ivory cheek patch and orange fin edges mark this active grazer.', 'tang solo'],
  ['Sailfin Tang', 38, 220, 24, 28, 1, 'e1a961', '564341', 'bars', 'Huge dorsal and anal fins open into a striped sail.', 'tang solo'],
  ['Kole Tang', 18, 75, 24, 28, 1, '85486a', 'efa356', 'stripe', 'Its yellow eye ring shines while it grazes film from rock.', 'tang solo'],
  ['Tomini Tang', 16, 75, 24, 28, 1, '827377', 'fbb64b', 'tail', 'Orange-tipped fins flutter above this compact bristletooth grazer.', 'tang solo'],
  ['Naso Tang', 45, 250, 24, 28, 1, '83919a', 'ff943a', 'tail', 'Bright orange lips and a long body need a very wide reef.', 'tang solo', 'oval'],
  ['Foxface Rabbitfish', 24, 125, 24, 28, 1, 'ffdd25', '302b3c', 'patches', 'This shy yellow browser wears a dark mask over its pointed face.', 'solo']
])

family('salt', 'Reef angels & butterflies', 'deep', 'middle', [
  ['Flame Angelfish', 10, 55, 24, 28, 1, 'ff561c', '352542', 'bars', 'Flame orange sides and dark bars dart between coral heads.', 'angel solo coralBiter'],
  ['Coral Beauty Angelfish', 11, 55, 24, 28, 1, '583db1', 'ff782e', 'bars', 'Sapphire fin edges frame an orange belly on this dwarf angel.', 'angel solo coralBiter'],
  ['Lemonpeel Angelfish', 14, 70, 24, 28, 1, 'ffe333', '497df4', 'tail', 'Vivid blue rims the eyes and fins of this yellow coral nipper.', 'angel solo coralBiter'],
  ['Flameback Angelfish', 8, 55, 24, 28, 1, '383194', 'ff9e23', 'patches', 'An orange blaze runs over a tiny blue reef grazer.', 'angel solo coralBiter'],
  ['Emperor Angelfish', 40, 250, 24, 28, 1, '1448a2', 'f9d454', 'stripe', 'Blue and gold lines trace the adult form of this majestic browser.', 'angel solo coralBiter'],
  ['Queen Angelfish', 45, 250, 24, 28, 1, '4aaadc', 'ffdc38', 'tail', 'A blue crown spot sits above a face edged in gold.', 'angel solo coralBiter'],
  ['Regal Angelfish', 25, 125, 24, 28, 1, 'ffa52f', 'd8ecff', 'bands', 'White-blue bands break up a warm apricot body.', 'angel solo coralBiter'],
  ['Copperband Butterflyfish', 20, 100, 24, 28, 1, 'fff9e7', 'ee912d', 'bars', 'Its long narrow snout probes tiny gaps between rocks.', 'solo gentle'],
  ['Raccoon Butterflyfish', 20, 100, 24, 28, 1, 'ffd450', '34303c', 'patches', 'A bold eye mask inspires its name and hides its gaze.', 'solo coralBiter'],
  ['Longnose Butterflyfish', 22, 125, 24, 28, 1, 'ffdd24', '25263a', 'patches', 'The pointed snout picks food from the tiniest crevices.', 'solo gentle'],
  ['Schooling Bannerfish', 20, 125, 24, 28, 3, 'fff3cb', '272838', 'bands', 'Long white pennants stream behind a small group.', 'flowing', 'angel']
])

family('salt', 'Wrasses & reef fish', 'slim', 'middle', [
  ['Six Line Wrasse', 8, 30, 24, 28, 1, '7251b7', 'ff8942', 'stripe', 'This stripe-clad hunter weaves through dense reef rock.', 'solo bully'],
  ['Yellow Coris Wrasse', 12, 55, 24, 28, 1, 'ffdc21', 'f6bd23', 'solid', 'A streak of gold that buries itself in sand to sleep.', 'solo'],
  ['Melanurus Wrasse', 14, 55, 24, 28, 1, '46c6c9', 'ed6e54', 'stripe', 'Fine sunset stripes follow its turquoise flanks.', 'solo'],
  ['Carpenter\'s Flasher Wrasse', 8, 40, 24, 28, 1, 'fb9439', '83d8fb', 'neon', 'The males flash brilliant blue lines during their displays.'],
  ['Leopard Wrasse', 14, 75, 24, 28, 1, 'f6f3e0', '372d43', 'spots', 'A speckled reef explorer rests beneath soft sand.', 'solo gentle'],
  ['Royal Gramma', 8, 29, 24, 28, 1, '8333cf', 'ffcc25', 'tail', 'A violet front and yellow tail peek out from dim grottoes.', 'solo', 'oval'],
  ['Blackcap Basslet', 10, 30, 24, 28, 1, 'b347d7', '292343', 'patches', 'A dark cap crowns this violet cave dweller.', 'solo', 'oval'],
  ['Orchid Dottyback', 8, 30, 24, 28, 1, 'cc44dc', '9239b6', 'solid', 'A vivid orchid-colored hunter that protects a favorite hole.', 'solo'],
  ['Banggai Cardinalfish', 8, 30, 24, 28, 1, 'e8e8dd', '252635', 'bars', 'Long black-tipped fins hover almost motionless beside branches.', 'pair flowing', 'deep'],
  ['Pajama Cardinalfish', 9, 40, 24, 28, 4, 'ece1ab', 'd86b60', 'spots', 'Round red eyes and a polka-dot rear half give a playful look.', 'gentle', 'deep'],
  ['Lyretail Anthias', 14, 100, 24, 28, 5, 'fe8435', 'ed4160', 'tail', 'A loose group of peach and pink fish rides the reef current.', '', 'oval'],
  ['Flame Hawkfish', 9, 30, 24, 28, 1, 'ff4331', '402831', 'patches', 'This scarlet ambush hunter perches high on rocks.', 'hunter solo', 'bottom', 'bottom'],
  ['Longnose Hawkfish', 13, 40, 24, 28, 1, 'fff7de', 'e44b30', 'bars', 'Red crosshatching camouflages a narrow-nosed predator.', 'hunter solo', 'long', 'bottom']
])

family('salt', 'Marine predators', 'puffer', 'middle', [
  ['Valentini Puffer', 11, 30, 24, 28, 1, 'f7ecc6', '413037', 'patches', 'The saddleback puffer nibbles shells and flowing fins.', 'nipper hunter solo coralBiter'],
  ['Porcupine Puffer', 35, 180, 24, 28, 1, 'ddc886', '503934', 'spots', 'A rounded predator with a crushing beak and retractable spines.', 'hunter solo messy'],
  ['Dogface Puffer', 33, 125, 24, 28, 1, 'afa392', '544546', 'patches', 'A rounded snout and dark eyes give it a puppy-like face.', 'hunter solo messy'],
  ['Clown Triggerfish', 45, 250, 24, 28, 1, '232437', 'fff7e9', 'spots', 'Huge white dots mark a highly territorial reef predator.', 'exclusive solo hunter', 'deep'],
  ['Picasso Triggerfish', 25, 125, 24, 28, 1, 'efd591', '413854', 'patches', 'Sharp graphic markings suit its bold and solitary nature.', 'exclusive solo hunter', 'deep'],
  ['Volitan Lionfish', 38, 125, 24, 28, 1, 'eed1ae', '8b3a35', 'bands', 'A slow fan-finned hunter can engulf surprisingly large prey.', 'hunter flowing', 'angel'],
  ['Dwarf Zebra Lionfish', 18, 55, 24, 28, 1, 'f5dcc1', '8f4130', 'bands', 'A small striped ambush predator still needs sizeable companions.', 'hunter flowing', 'angel'],
  ['Snowflake Moray', 75, 125, 23, 28, 1, 'f9e5bc', '473844', 'patches', 'A winding cave dweller hunts small animals among rocks.', 'hunter solo', 'long', 'bottom']
])

family('fresh', 'Shrimp & snails', 'shrimp', 'bottom', [
  ['Cherry Shrimp', 2.5, 2, 18, 27, 5, 'fb4134', 'ff9564', 'solid', 'A scarlet cleanup crew picks between leaves and pebbles.', 'invert'],
  ['Blue Dream Shrimp', 2.5, 2, 18, 27, 5, '2469cd', '52c9ff', 'solid', 'Deep blue freshwater shrimp stand out against pale fine sand.', 'invert'],
  ['Yellow Goldenback Shrimp', 2.5, 2, 18, 27, 5, 'ffc51f', 'fff3a7', 'stripe', 'A bright golden line runs over each tiny arched back.', 'invert'],
  ['Crystal Red Shrimp', 3, 5, 19, 24, 6, 'fff2dc', 'eb4937', 'bands', 'Red and white bands brighten a cool low-flow garden.', 'invert'],
  ['Amano Shrimp', 5, 10, 20, 27, 4, 'c1bc91', '886849', 'spots', 'Speckled algae grazers love broad surfaces and shelters.', 'invert'],
  ['Ramshorn Snail', 2, 2, 18, 27, 1, 'c97558', 'ffbe90', 'solid', 'A flat spiral shell turns slowly as it browses algae.', 'invert', 'snail'],
  ['Zebra Nerite Snail', 3, 5, 20, 28, 1, 'ebb442', '483634', 'bars', 'Angular black stripes decorate an excellent glass cleaner.', 'invert', 'snail'],
  ['Golden Mystery Snail', 5, 10, 20, 27, 1, 'fcbf35', 'ffdf83', 'solid', 'Long feelers explore ahead of a buttery yellow shell.', 'invert', 'snail']
])

family('salt', 'Shrimp & snails', 'shrimp', 'bottom', [
  ['Skunk Cleaner Shrimp', 6, 20, 24, 28, 1, 'fd6137', 'fff5dc', 'stripe', 'Long antennae mark a fish cleaning station on a reef ledge.', 'invert'],
  ['Fire Shrimp', 5, 20, 24, 28, 1, 'd82431', 'fff6db', 'spots', 'This crimson spotted shrimp prefers a shadowy overhang.', 'invert'],
  ['Peppermint Shrimp', 5, 10, 24, 28, 1, 'ffcabb', 'e74a3c', 'stripe', 'Thin red stripes hide a shy scavenger among stones.', 'invert'],
  ['Trochus Snail', 4, 10, 24, 28, 1, 'b89680', '825d62', 'bands', 'A cone-shaped shell carries this algae grazer across the reef.', 'invert', 'snail'],
  ['Nassarius Snail', 2, 5, 24, 28, 1, 'ceab76', '8c6f54', 'spots', 'A tiny scavenger slips beneath soft sand between meals.', 'invert', 'snail']
])
