var coreCss = require('../../stylesheets/style.styl');
var css = require('../../stylesheets/domino-tiles.styl');
var logic = require('./domino-tiles-logic');

$(function () {
    var pipPositions = {
        0: [],
        1: [5],
        2: [1, 9],
        3: [1, 5, 9],
        4: [1, 3, 7, 9],
        5: [1, 3, 5, 7, 9],
        6: [1, 3, 4, 6, 7, 9],
    };
    var levels = [
        [[5, 1], [1, 3], [2, 3], [4, 5]],
        [[6, 2], [5, 0], [2, 4], [0, 1], [2, 3], [1, 5], [5, 2], [6, 5]],
        [[0, 3], [0, 4], [1, 2], [1, 4], [1, 6], [2, 5], [3, 4], [4, 5], [4, 6]],
        [[0, 3], [2, 3], [1, 2], [1, 4], [1, 6], [2, 5], [3, 4], [4, 5], [4, 6]],
    ];

    function DominoLevel($root, values) {
        this.$root = $root;
        this.$bank = $root.find('[data-role="bank"]');
        this.$chain = $root.find('[data-role="chain"]');
        this.$status = $root.find('[data-role="status"]');
        this.values = values;
        this.tiles = [];
        this.slots = [];
        this.draggedTile = null;
        this.pointerDrag = null;
        this.solved = false;
    }

    DominoLevel.prototype.reset = function () {
        this.tiles = this.values.map(function (tile, id) {
            return {id: id, values: tile.slice(), flipped: false, slot: null};
        });
        this.slots = this.values.map(function () { return null; });
        this.draggedTile = null;
        this.removePointerGhost();
        this.solved = false;
        this.$status.text('');
        this.render();
    };

    DominoLevel.prototype.tileMarkup = function (tile, inChain) {
        var values = logic.orientedValues(tile);
        var $tile = $('<button type="button" class="domino-tile"></button>');

        function halfMarkup(value, side) {
            var $half = $('<span class="domino-half"></span>').addClass('domino-half--' + side);
            var $pips = $('<span class="domino-pips" aria-hidden="true"></span>');
            pipPositions[value].forEach(function (position) {
                $pips.append($('<span class="domino-pip"></span>').addClass('domino-pip--' + position));
            });
            return $half.append($pips);
        }

        $tile.toggleClass('domino-tile--horizontal', inChain);
        $tile.attr({
            'data-tile': tile.id,
            'draggable': 'true',
            'aria-label': 'Domino ' + values[0] + '–' + values[1] + '. Click to flip; drag to move.',
        });
        $tile.append(halfMarkup(values[0], 'left'));
        $tile.append(halfMarkup(values[1], 'right'));
        return $tile;
    };

    DominoLevel.prototype.render = function () {
        var self = this;
        this.$bank.empty();
        this.$chain.empty();

        this.tiles.forEach(function (tile) {
            if (tile.slot === null) {
                self.$bank.append(self.tileMarkup(tile, false));
            }
        });
        if (!this.$bank.children().length) {
            this.$bank.append('<span class="domino-bank-empty">All tiles are in the chain.</span>');
        }

        this.slots.forEach(function (tileId, slotIndex) {
            var $slot = $('<div class="domino-slot"></div>');
            $slot.attr({
                'data-slot': slotIndex,
                'aria-label': 'Position ' + (slotIndex + 1),
            });
            if (tileId !== null) {
                $slot.append(self.tileMarkup(self.tiles[tileId], true));
            }
            self.$chain.append($slot);
        });

        this.markMismatches();
    };

    DominoLevel.prototype.markMismatches = function () {
        var self = this;
        var mismatches = logic.findMismatches(this.tiles, this.slots);
        this.$chain.find('.domino-half').removeClass('is-mismatch');

        mismatches.forEach(function (slotIndex) {
            self.$chain.find('[data-slot="' + slotIndex + '"] .domino-half--right').addClass('is-mismatch');
            self.$chain.find('[data-slot="' + (slotIndex + 1) + '"] .domino-half--left').addClass('is-mismatch');
        });

        var complete = this.slots.every(function (tileId) { return tileId !== null; });
        if (complete && mismatches.length === 0 && !this.solved) {
            this.solved = true;
            var level = this.$root.attr('data-level');
            $('.domino-tabs a[href="#domino-level-' + level + '"]').closest('li').addClass('success');
            this.$status.text('The chain is complete and all adjacent numbers match.');
            $('#congratulations_modal').modal('show');
        }
    };

    DominoLevel.prototype.moveTile = function (tileId, targetSlot) {
        var tile = this.tiles[tileId];
        var oldSlot = tile.slot;
        var displacedId = this.slots[targetSlot];

        if (oldSlot === targetSlot) {
            return;
        }
        if (oldSlot !== null) {
            this.slots[oldSlot] = displacedId;
            if (displacedId !== null) {
                this.tiles[displacedId].slot = oldSlot;
            }
        } else if (displacedId !== null) {
            this.tiles[displacedId].slot = null;
        }

        this.slots[targetSlot] = tileId;
        tile.slot = targetSlot;
        this.render();
    };

    DominoLevel.prototype.returnToBank = function (tileId) {
        var tile = this.tiles[tileId];
        if (tile.slot === null) {
            return;
        }
        this.slots[tile.slot] = null;
        tile.slot = null;
        this.render();
    };

    DominoLevel.prototype.flipTile = function (tileId) {
        this.tiles[tileId].flipped = !this.tiles[tileId].flipped;
        this.render();
    };

    DominoLevel.prototype.removePointerGhost = function () {
        $('.domino-drag-ghost').remove();
        this.pointerDrag = null;
        this.$root.find('.is-drop-target').removeClass('is-drop-target');
    };

    DominoLevel.prototype.bind = function () {
        var self = this;

        this.$root.on('click', '.domino-tile', function () {
            if ($(this).data('suppress-click')) {
                $(this).removeData('suppress-click');
                return;
            }
            self.flipTile(Number($(this).attr('data-tile')));
        });

        this.$root.on('dragstart', '.domino-tile', function (event) {
            self.draggedTile = Number($(this).attr('data-tile'));
            event.originalEvent.dataTransfer.effectAllowed = 'move';
            event.originalEvent.dataTransfer.setData('text/plain', String(self.draggedTile));
            $(this).addClass('is-dragging');
        });
        this.$root.on('dragend', '.domino-tile', function () {
            self.draggedTile = null;
            self.$root.find('.is-dragging, .is-drop-target').removeClass('is-dragging is-drop-target');
        });
        this.$root.on('dragover', '.domino-slot, .domino-bank', function (event) {
            event.preventDefault();
            self.$root.find('.is-drop-target').removeClass('is-drop-target');
            $(this).addClass('is-drop-target');
            event.originalEvent.dataTransfer.dropEffect = 'move';
        });
        this.$root.on('dragleave', '.domino-slot, .domino-bank', function () {
            $(this).removeClass('is-drop-target');
        });
        this.$root.on('drop', '.domino-slot', function (event) {
            event.preventDefault();
            var tileId = self.draggedTile;
            if (tileId === null) {
                tileId = Number(event.originalEvent.dataTransfer.getData('text/plain'));
            }
            self.moveTile(tileId, Number($(this).attr('data-slot')));
        });
        this.$root.on('drop', '.domino-bank', function (event) {
            event.preventDefault();
            if (self.draggedTile !== null) {
                self.returnToBank(self.draggedTile);
            }
        });

        this.$root.on('pointerdown', '.domino-tile', function (event) {
            if (event.originalEvent.pointerType === 'mouse') {
                return;
            }
            var original = event.originalEvent;
            self.pointerDrag = {
                tileId: Number($(this).attr('data-tile')),
                source: this,
                startX: original.clientX,
                startY: original.clientY,
                active: false,
            };
            this.setPointerCapture(original.pointerId);
        });
        this.$root.on('pointermove', '.domino-tile', function (event) {
            if (!self.pointerDrag) {
                return;
            }
            var original = event.originalEvent;
            var drag = self.pointerDrag;
            var distance = Math.hypot(original.clientX - drag.startX, original.clientY - drag.startY);
            if (!drag.active && distance > 7) {
                drag.active = true;
                var $ghost = $(drag.source).clone().addClass('domino-drag-ghost');
                $('body').append($ghost);
            }
            if (drag.active) {
                event.preventDefault();
                $('.domino-drag-ghost').css({left: original.clientX, top: original.clientY});
                var target = document.elementFromPoint(original.clientX, original.clientY);
                self.$root.find('.is-drop-target').removeClass('is-drop-target');
                $(target).closest('.domino-slot, .domino-bank').addClass('is-drop-target');
            }
        });
        this.$root.on('pointerup pointercancel', '.domino-tile', function (event) {
            if (!self.pointerDrag) {
                return;
            }
            var drag = self.pointerDrag;
            if (drag.active && event.type === 'pointerup') {
                var original = event.originalEvent;
                var target = document.elementFromPoint(original.clientX, original.clientY);
                var $slot = $(target).closest('.domino-slot');
                if ($slot.length) {
                    self.moveTile(drag.tileId, Number($slot.attr('data-slot')));
                } else if ($(target).closest('.domino-bank').length) {
                    self.returnToBank(drag.tileId);
                }
                $(drag.source).data('suppress-click', true);
            }
            self.removePointerGhost();
        });

        this.$root.on('keydown', '.domino-tile', function (event) {
            var tileId = Number($(this).attr('data-tile'));
            var tile = self.tiles[tileId];
            if ((event.key === 'Delete' || event.key === 'Backspace') && tile.slot !== null) {
                event.preventDefault();
                self.returnToBank(tileId);
            } else if (tile.slot !== null && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
                event.preventDefault();
                var nextSlot = tile.slot + (event.key === 'ArrowLeft' ? -1 : 1);
                if (nextSlot >= 0 && nextSlot < self.slots.length) {
                    self.moveTile(tileId, nextSlot);
                    self.$chain.find('[data-slot="' + nextSlot + '"] .domino-tile').focus();
                }
            }
        });

        this.$root.find('.reset').on('click', function () { self.reset(); });
        this.$root.find('.impossible').on('click', function () {
            var impossible = !logic.hasEulerTrail(self.values);
            if (impossible) {
                var level = self.$root.attr('data-level');
                $('.domino-tabs a[href="#domino-level-' + level + '"]').closest('li').addClass('success');
                self.solved = true;
                self.$status.text('This set of dominoes cannot be arranged into a chain.');
                $('#congratulations_modal').modal('show');
            } else {
                $('#possible_modal h4').text("In fact, it's possible.");
                $('#possible_modal').modal('show');
            }
        });
    };

    $('.domino-level').each(function () {
        var $level = $(this);
        var levelIndex = Number($level.attr('data-level')) - 1;
        var game = new DominoLevel($level, levels[levelIndex]);
        game.bind();
        game.reset();
    });
});
