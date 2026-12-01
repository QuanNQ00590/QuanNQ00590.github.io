(function () {
  "use strict";
  var C = PTT.CONFIG;

  function rows(spec) {
    return spec.split("/").map(function (r) { return r.trim(); });
  }

  // Each entry is an authored pixel silhouette. Runtime preparation only
  // partitions these fixed cells into deterministic, fixed-orientation pieces.
  var ART = [
    ["Pencil", "..##.. /.####. /######/.####./..##.."],
    ["Paintbrush", "##.... /###... /.###.. /..##.. /..##.. /..##.. /..##.."],
    ["Eraser", ".####./######/######/.####."],
    ["Crayon", "..##../.####./.####./.####./.####./######/.####."],
    ["Paint Tube", ".####./######/######/######/.####./..##.."],
    ["Paint Palette", ".####./######/##..##/###.##/.####."],
    ["Sketchbook", "#######/#######/##...##/##...##/#######"],
    ["Artist Cup", "##....##/##....##/##....##/###..###/.######./..####.."],
    ["Desk Lamp", "..###../.#####./...##../...##../.####./######"],
    ["Camera", ".##.##./#######/##...##/##...##/#######"],

    ["Apple", "...##.../.######./########/########/.######./..####.."],
    ["Strawberry", ".##.##./.#####./#######/.#####./..###../...#..."],
    ["Cupcake", ".#####./#######/#######/.#####./.#####./..###.."],
    ["Ice Cream", "..###../.#####./#######/..###../..###.../...#...."],
    ["Pizza Slice", "########/.######./.######./..####../...##.../...##..."],
    ["Burger", ".#####./#######/.#####./#######/.#####."],
    ["Teapot", "..####.../.######../########/#######./.#####.."],
    ["Watering Can", "...###.../.#######./#########/.#######./..####..."],
    ["Flower Pot", "..##.##../.#######./..#####../..#####../.#######./..#####.."],
    ["Sunflower", "..##.##../.#######./..#####../...###.../...###.../..#####.."],

    ["Butterfly", "##..##/######/.####./######/##..##"],
    ["Snail", "....####../..#######./.########./##########/..######.."],
    ["Ladybug", "..####../.######./########/########/.######./..####.."],
    ["Tropical Fish", "...######../##########/###########/...######../.....##...."],
    ["Turtle", "...####.../.########./##########/.########./..##..##.."],
    ["Duck", ".....###../....#####./..#######./#########./.#######../..#####..."],
    ["Cat Face", ".##..##./########/########/##.##.##/.######./..####.."],
    ["Dog Face", "##....##/########/.######./##.##.##/.######./..####.."],
    ["Owl", "..####../.######./##.##.##/########/.######./..#..#.."],
    ["Fox", "##....##/.######./########/##.##.##/.######./...##..."],

    ["Rabbit", "..##..##../..##..##../.########./##########/###.##.###/.########."],
    ["Panda", "###....###/.########./##########/###.##.###/.########./...#####.."],
    ["Koala", "####..####/##########/.########./###.##.###/.########./....###..."],
    ["Penguin", "...####.../..######../.########./##########/##########/.###..###."],
    ["Seahorse", "....#####./...#######/....#####./..######../.#####..../.######..."],
    ["Dolphin", "....######../..#########/###########/.#########../...###....."],
    ["Crab", "##.####.##/.########./##########/.########./##......##"],
    ["Octopus", "...####.../..######../.########./##########/##.##.##.#/##.##.##.#"],
    ["Whale", "......##.../...########/.##########/###########/.########../..##..##..."],
    ["Flamingo", "....####../...######./....####../.....##.../...####.../...##...../..####...."],

    ["Tree", "....##..../..######../.########./##########/...####.../...####.../..######.."],
    ["Cactus", "...###..../#..###..#./#########./...###..../...###..../..#####..."],
    ["Mushroom", "...####.../.########./##########/..######../...####.../..######.."],
    ["Leaf", ".....###../...######./.########./#########./.######.../...###....."],
    ["Rainbow", "..########../.##########/###......###/##........##/##........##"],
    ["Sun and Cloud", "..###......./.#####..##../#######.####/.###########./..########.."],
    ["Mountain", ".....##...../....####..../..########../.##########./############"],
    ["Sailboat", ".....##..../....####.../...######../..########./.....##..../.##########"],
    ["Lighthouse", "....####..../...######.../...######.../....####..../...######.../..########.."],
    ["Beach Umbrella", "....####..../..########../############/.....##...../.....##...../...######..."],

    ["Bicycle", "..###....###../.#####..#####./###.######.###/.####....####./..###....###.."],
    ["Scooter", ".........###./.........###./..##########/############/..###....###."],
    ["Car", "....######../..##########./############/###......###/.###......###."],
    ["Bus", ".##########./############/##.##.##.##/############/.###....###."],
    ["Train", "..########../.##########./############/###.####.###/.###....###."],
    ["Airplane", ".....##...../##...##...##/############/.##########../....####...."],
    ["Hot Air Balloon", "...######.../..########../.##########./..########../...######.../....####..../...######..."],
    ["Rocket", ".....##...../...######.../..########../..########../.##########./...##..##..."],
    ["Tractor", "..####......./.########.../###########./############/..###...#####."],
    ["Fire Truck", "..##########./############/####.#######/############/.###.....###."],

    ["House", ".....##...../...######.../.##########./############/###..##..###/###..##..###"],
    ["Windmill", "##...##...##/.###.##.###./..########../############/....####..../...######..."],
    ["Barn", "....####..../..########../############/###..##..###/###.####.###/############"],
    ["City Building", "..########../..########../..##.##.##../..########../..##.##.##../############"],
    ["Bridge", "############/############/##..####..##/##..####..##/##..####..##"],
    ["Clock Tower", "...######.../..########../..##.##.##../..########../...####..../..######...."],
    ["Historic Castle", "##..##..##../############/############/###..##..###/###..##..###/############"],
    ["Camping Tent", ".....##...../....####..../...######.../..########../.##########./############"],
    ["Backpack", "....####..../..########../.##########./############/###......###/.##########."],
    ["Suitcase", "....####..../...######.../.##########./############/############/.###....###."],

    ["Headphones", "...######.../.##########./###......###/##........##/#####..#####/..###..###.."],
    ["Game Controller", "...######.../.##########./############/###.####.###/############/.###....###."],
    ["Smartphone", "....######../...########./...##..##../...######../...##..##../...########."],
    ["Laptop", "..########../..########../..########../..########../############/.##########."],
    ["Toy Robot", "...######.../..########../..##.##.##../..########../.##########./.###.##.###."],
    ["Teddy Bear", "###......###/.##########./############/###.####.###/.##########./..###..###.."],
    ["Gift Box", "..##.##.##../.##########./############/....####..../############/....####...."],
    ["Birthday Cake", "..##..##..../..##..##..../.##########./############/############/.##########."],
    ["Music Note", "......######/......######/......##..../......##..../.#######..../######......"],
    ["Guitar", ".......####./......######/......####../....####..../..######..../.######...../..####......"],

    ["Drum", "..########../.##########./############/###.####.###/############/.##########."],
    ["Violin", ".....####.../....######../.....####.../...######.../..########../....####..../...######..."],
    ["Sewing Machine", "..########../.##########./.#######..../.##########./############/###......###"],
    ["Typewriter", "..########../.##########./############/##.##.##.##/############/.##########."],
    ["Coffee Machine", "..########../.##########./.###..####../.##########./.###..#####./..########.."],
    ["Chef Hat", "..##.##.##../.##########./############/.##########./..########../..########.."],
    ["Crown", "##...##...##/###.####.###/.##########./############/.##########."],
    ["Trophy", "##.######.##/############/.##########./....####..../...######.../.##########."],
    ["World Globe", "...######.../.##########./############/###.####.###/############/.##########./...######..."],
    ["Artist at Easel", "...###...####/...###..#####/...###.####../.#########../.##########./...###..###../..########../.#########.."]
  ];

  function cellsFromRows(source) {
    var result = [];
    source.forEach(function (line, y) {
      for (var x = 0; x < line.length; x += 1) if (line.charAt(x) === "#") result.push({ x: x, y: y });
    });
    return result;
  }

  function key(x, y) { return x + "," + y; }
  function partition(sourceCells, desiredCount) {
    var indexByKey = {}, neighbors = [];
    sourceCells.forEach(function (c, i) { indexByKey[key(c.x,c.y)] = i; });
    sourceCells.forEach(function (c) {
      neighbors.push([[1,0],[-1,0],[0,1],[0,-1]].map(function (d) {
        return indexByKey[key(c.x + d[0], c.y + d[1])];
      }).filter(function (n) { return n !== undefined; }));
    });
    var available = sourceCells.map(function () { return true; });
    var failed = {};

    function feasibility(groupsLeft) {
      var remainingCount = available.reduce(function (n, yes) { return n + (yes ? 1 : 0); }, 0);
      if (remainingCount < groupsLeft * 2 || remainingCount > groupsLeft * 5) return false;
      var visited = {}, minGroups = 0, maxGroups = 0;
      for (var i = 0; i < available.length; i += 1) {
        if (!available[i] || visited[i]) continue;
        var queue = [i], size = 0; visited[i] = true;
        while (queue.length) {
          var at = queue.shift(); size += 1;
          neighbors[at].forEach(function (n) {
            if (available[n] && !visited[n]) { visited[n] = true; queue.push(n); }
          });
        }
        if (size === 1) return false;
        minGroups += Math.ceil(size / 5);
        maxGroups += Math.floor(size / 2);
      }
      return groupsLeft >= minGroups && groupsLeft <= maxGroups;
    }

    function candidateGroups(seed, minSize, maxSize) {
      var output = [], emitted = {};
      function expand(group, frontier) {
        var signature = group.slice().sort(function (a,b) { return a-b; }).join(",");
        if (group.length >= minSize && !emitted[signature]) { emitted[signature] = true; output.push(group.slice()); }
        if (group.length >= maxSize) return;
        for (var f = 0; f < frontier.length; f += 1) {
          var next = frontier[f];
          if (!available[next] || group.indexOf(next) >= 0) continue;
          var nextGroup = group.concat(next);
          var nextFrontier = frontier.slice(f + 1);
          neighbors[next].forEach(function (n) {
            if (available[n] && nextGroup.indexOf(n) < 0 && nextFrontier.indexOf(n) < 0) nextFrontier.push(n);
          });
          expand(nextGroup, nextFrontier);
        }
      }
      expand([seed], neighbors[seed].slice());
      return output;
    }

    function solve(groupsLeft) {
      if (groupsLeft === 0) return available.some(function (v) { return v; }) ? null : [];
      var remaining = available.reduce(function (n, yes) { return n + (yes ? 1 : 0); }, 0);
      var stateKey = groupsLeft + ":" + available.map(function (v) { return v ? "1" : "0"; }).join("");
      if (failed[stateKey]) return null;
      var seed = available.indexOf(true);
      var minSize = Math.max(2, remaining - (groupsLeft - 1) * 5);
      var maxSize = Math.min(5, remaining - (groupsLeft - 1) * 2);
      var ideal = remaining / groupsLeft;
      var candidates = candidateGroups(seed, minSize, maxSize).sort(function (a, b) {
        return Math.abs(a.length - ideal) - Math.abs(b.length - ideal);
      });
      for (var c = 0; c < candidates.length; c += 1) {
        candidates[c].forEach(function (i) { available[i] = false; });
        if (feasibility(groupsLeft - 1)) {
          var tail = solve(groupsLeft - 1);
          if (tail) return [candidates[c].map(function (i) { return sourceCells[i]; })].concat(tail);
        }
        candidates[c].forEach(function (i) { available[i] = true; });
      }
      failed[stateKey] = true;
      return null;
    }

    var exact = solve(desiredCount);
    if (exact) return exact;

    // Conservative deterministic fallback for an unusually awkward silhouette.
    var groups = sourceCells.map(function (c) { return [{ x: c.x, y: c.y }]; });
    var ideal = sourceCells.length / desiredCount;
    function adjacent(a, b) {
      return a.some(function (ca) {
        return b.some(function (cb) { return Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y) === 1; });
      });
    }
    while (groups.length > desiredCount) {
      var bestA = -1, bestB = -1, bestScore = -Infinity;
      for (var a = 0; a < groups.length; a += 1) {
        for (var b = a + 1; b < groups.length; b += 1) {
          var combined = groups[a].length + groups[b].length;
          if (combined > 5 || !adjacent(groups[a], groups[b])) continue;
          var singletonBonus = groups[a].length === 1 || groups[b].length === 1 ? 1000 : 0;
          var pairBonus = groups[a].length === 1 && groups[b].length === 1 ? 250 : 0;
          var score = singletonBonus + pairBonus - Math.abs(combined - ideal) * 30 - combined;
          if (score > bestScore) { bestScore = score; bestA = a; bestB = b; }
        }
      }
      if (bestA < 0) break;
      groups[bestA] = groups[bestA].concat(groups[bestB]);
      groups.splice(bestB, 1);
    }
    return groups;
  }

  function prepareLevel(entry, index) {
    var sourceRows = rows(entry[1]);
    var cells = cellsFromRows(sourceRows);
    var ranges = [[4,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,15]];
    var band = Math.floor(index / 10);
    var range = ranges[band];
    var preferred = range[0] + (index % (range[1] - range[0] + 1));
    if (index === 89) preferred = 13;
    var feasibleMin = Math.ceil(cells.length / 5);
    var feasibleMax = Math.floor(cells.length / 2);
    var desiredCount = Math.max(feasibleMin, Math.min(feasibleMax, preferred));
    var rawPieces = partition(cells, desiredCount);
    var targetColors = {};
    var colorRanges = [[3,4],[4,5],[4,6],[5,6],[5,7],[6,7],[6,8],[7,8],[8,8]];
    var colorRange = colorRanges[band];
    var activeColorCount = colorRange[0] + (index % (colorRange[1] - colorRange[0] + 1));
    var colorStep = activeColorCount === 3 || activeColorCount === 6 ? 5 : 3;
    var pieces = rawPieces.map(function (group, pieceIndex) {
      var minX = Math.min.apply(null, group.map(function (c) { return c.x; }));
      var minY = Math.min.apply(null, group.map(function (c) { return c.y; }));
      var color = (pieceIndex * colorStep + index) % activeColorCount;
      group.forEach(function (c) { targetColors[key(c.x, c.y)] = color; });
      return {
        id: pieceIndex,
        color: color,
        targetAnchor: { x: minX, y: minY },
        cells: group.map(function (c) { return { x: c.x - minX, y: c.y - minY }; }),
        targetCells: group.map(function (c) { return { x: c.x, y: c.y }; })
      };
    });
    var timerRanges = [[60,75],[70,85],[80,95],[90,105],[100,115],[110,125],[120,135],[130,145],[140,165]];
    var timerRange = timerRanges[band];
    var seconds = timerRange[0] + Math.round((index % 10) * (timerRange[1] - timerRange[0]) / 9);
    return {
      number: index + 1,
      name: entry[0],
      duration: Math.min(165, seconds),
      width: Math.max.apply(null, cells.map(function (c) { return c.x; })) + 1,
      height: Math.max.apply(null, cells.map(function (c) { return c.y; })) + 1,
      cells: cells.map(function (c) { return { x: c.x, y: c.y, color: targetColors[key(c.x, c.y)] }; }),
      pieces: pieces,
      tutorial: index === 0,
      difficulty: band + 1,
      activeColors: activeColorCount
    };
  }

  function validate(level) {
    var errors = [], target = {}, covered = {};
    function isConnected(cells) {
      if (!cells.length) return false;
      var lookup = {}, visited = {}, queue = [cells[0]];
      cells.forEach(function (c) { lookup[key(c.x,c.y)] = c; });
      visited[key(cells[0].x,cells[0].y)] = true;
      while (queue.length) {
        var at = queue.shift();
        [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {
          var k = key(at.x+d[0],at.y+d[1]);
          if (lookup[k] && !visited[k]) { visited[k] = true; queue.push(lookup[k]); }
        });
      }
      return Object.keys(visited).length === cells.length;
    }
    if (!isConnected(level.cells)) errors.push("silhouette disconnected");
    level.cells.forEach(function (c) { target[key(c.x,c.y)] = true; });
    level.pieces.forEach(function (piece) {
      if (piece.cells.length < 2 || piece.cells.length > 5) errors.push("piece size " + piece.cells.length);
      if (!isConnected(piece.cells)) errors.push("piece disconnected " + piece.id);
      piece.targetCells.forEach(function (c) {
        var k = key(c.x,c.y); covered[k] = (covered[k] || 0) + 1;
        if (!target[k]) errors.push("piece outside silhouette");
      });
    });
    Object.keys(target).forEach(function (k) { if (covered[k] !== 1) errors.push("coverage " + k); });
    return errors;
  }

  PTT.LEVELS = ART.map(prepareLevel);
  PTT.validateLevels = function () {
    var report = [];
    PTT.LEVELS.forEach(function (level) {
      var errors = validate(level);
      if (errors.length) report.push({ level: level.number, errors: errors });
    });
    return report;
  };
}());
