function hasEulerTrail(tiles) {
    if (!tiles.length) {
        return true;
    }

    var degrees = {};
    var neighbors = {};

    tiles.forEach(function (tile) {
        var a = tile[0];
        var b = tile[1];

        degrees[a] = (degrees[a] || 0) + 1;
        degrees[b] = (degrees[b] || 0) + 1;
        neighbors[a] = neighbors[a] || [];
        neighbors[b] = neighbors[b] || [];
        neighbors[a].push(b);
        neighbors[b].push(a);
    });

    var vertices = Object.keys(degrees);
    var seen = {};
    var stack = [vertices[0]];

    while (stack.length) {
        var vertex = stack.pop();
        if (seen[vertex]) {
            continue;
        }
        seen[vertex] = true;
        neighbors[vertex].forEach(function (neighbor) {
            if (!seen[neighbor]) {
                stack.push(String(neighbor));
            }
        });
    }

    var connected = vertices.every(function (vertex) {
        return seen[vertex];
    });
    var oddVertices = vertices.filter(function (vertex) {
        return degrees[vertex] % 2 === 1;
    });

    return connected && (oddVertices.length === 0 || oddVertices.length === 2);
}

function orientedValues(tile) {
    return tile.flipped ? [tile.values[1], tile.values[0]] : tile.values.slice();
}

function findMismatches(tiles, slots) {
    var mismatches = [];

    for (var i = 0; i < slots.length - 1; i++) {
        if (slots[i] === null || slots[i + 1] === null) {
            continue;
        }
        var leftTile = tiles[slots[i]];
        var rightTile = tiles[slots[i + 1]];
        if (orientedValues(leftTile)[1] !== orientedValues(rightTile)[0]) {
            mismatches.push(i);
        }
    }

    return mismatches;
}

module.exports = {
    hasEulerTrail: hasEulerTrail,
    orientedValues: orientedValues,
    findMismatches: findMismatches,
};
