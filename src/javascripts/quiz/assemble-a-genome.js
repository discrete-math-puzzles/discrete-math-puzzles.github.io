var coreCss = require('../../stylesheets/style.styl');
var css = require('../../stylesheets/assemble-a-genome.styl');

$(function () {
    var alphabet = ['A', 'C', 'G', 'T'];
    var fragmentLength = 5;
    var levels = [
        ['AGTAC', 'TACGA', 'GTACG'],
        ['ATGCT', 'GCATG', 'ATGCA', 'CATGC', 'TGCAT'],
        ['GTCAC', 'ACGTT', 'TACGT', 'CGTCA', 'CGTTA', 'ACGTC', 'CACGT', 'GTACG', 'TCACG', 'ACGTA', 'CGTAC'],
    ];

    function GenomeLevel($root, fragments) {
        this.$root = $root;
        this.$fragments = $root.find('[data-role="fragments"]');
        this.$board = $root.find('[data-role="board"]');
        this.$status = $root.find('[data-role="status"]');
        this.fragments = fragments;
        this.symbols = fragments.map(function () { return 'A'; });
        this.symbols = this.symbols.concat(['A', 'A', 'A', 'A']);
        this.solved = false;
    }

    GenomeLevel.prototype.init = function () {
        var self = this;

        this.fragments.forEach(function (fragment) {
            var $fragment = $('<span class="genome-fragment"></span>');
            $fragment.attr('data-fragment', fragment).text(fragment);
            self.$fragments.append($fragment);
        });

        this.symbols.forEach(function (symbol, index) {
            var $control = $('<div class="genome-symbol-control"></div>');
            var $up = $('<button type="button" class="genome-step genome-step--up" aria-label="Next nucleotide"></button>').text('▲');
            var $symbol = $('<span class="genome-symbol" aria-live="off"></span>').attr('data-nucleotide', symbol).text(symbol);
            var $down = $('<button type="button" class="genome-step genome-step--down" aria-label="Previous nucleotide"></button>').text('▼');
            $control.attr('data-symbol-index', index).append($up, $symbol, $down);
            self.$board.append($control);
        });

        this.$root.on('click', '.genome-step', function () {
            var $control = $(this).closest('.genome-symbol-control');
            var index = Number($control.attr('data-symbol-index'));
            var direction = $(this).hasClass('genome-step--up') ? 1 : -1;
            self.changeSymbol(index, direction);
        });

        this.update();
    };

    GenomeLevel.prototype.changeSymbol = function (index, direction) {
        var currentIndex = alphabet.indexOf(this.symbols[index]);
        var nextIndex = (currentIndex + direction + alphabet.length) % alphabet.length;
        var symbol = alphabet[nextIndex];
        this.symbols[index] = symbol;
        this.$board.find('[data-symbol-index="' + index + '"] .genome-symbol')
            .attr('data-nucleotide', symbol)
            .text(symbol);
        this.update();
    };

    GenomeLevel.prototype.update = function () {
        var sequence = this.symbols.join('');
        var present = {};

        for (var i = 0; i <= sequence.length - fragmentLength; i++) {
            present[sequence.slice(i, i + fragmentLength)] = true;
        }

        this.$fragments.find('.genome-fragment').each(function () {
            var fragment = $(this).attr('data-fragment');
            $(this).toggleClass('is-found', Boolean(present[fragment]));
        });

        var complete = this.fragments.every(function (fragment) {
            return Boolean(present[fragment]);
        });

        if (complete && !this.solved) {
            this.solved = true;
            var level = this.$root.attr('data-level');
            $('.genome-tabs a[href="#genome-level-' + level + '"]').closest('li').addClass('success');
            this.$status.text('Every fragment appears in the assembled genome.');
            $('#congratulations_modal').modal('show');
        }
    };

    $('.genome-level').each(function () {
        var $level = $(this);
        var levelIndex = Number($level.attr('data-level')) - 1;
        new GenomeLevel($level, levels[levelIndex]).init();
    });
});
