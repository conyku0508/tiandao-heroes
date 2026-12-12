// Source rectangles in the 1254px atlas. Fit the ground diamond to 64×32 per tile.
export const islandArt=[
 ['headquarters',0,86,410,294,132,94],
 ['cottage',435,124,374,248,66,44],
 ['farmland',843,139,411,238,130,76],
 ['fishery',24,475,370,281,123,93],
 ['court',424,475,405,295,68,50],
 ['slope',842,485,412,279,242,164],
 ['spire',0,836,408,372,265,240],
 ['ledge',418,927,412,266,236,153],
 ['twins',839,875,415,319,256,197]
] as const;

// Art anchors sit on solid rock. Staggered depths keep buildings in front.
export const crest=[
 [19,19,'slope',169,93],
 [21,18,'twins',182,136],
 [24,18,'ledge',202,122],
 [23,20,'spire',202,169],
 [27,19,'twins',186,134],
 [21,22,'slope',142,77],
 [24,22,'ledge',158,86],
 [26,21,'slope',145,83],
 [28,20,'slope',135,86]
] as const;
