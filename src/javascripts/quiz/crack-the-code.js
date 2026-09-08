var coreCss = require('../../stylesheets/style.styl');
var css = require('../../stylesheets/crack-the-code.styl');

$(function () {
    var levels = [
        ['12', '45', '51'],
        ['27', '67', '71', '72'],
        ['16', '17', '58', '61', '78', '81', '82'],
        ['16', '26', '35', '48', '52', '57', '61', '63', '78', '84', '85', '95'],
    ];

    function CrackCodeLevel($root, fragments) {
        this.$root = $root;
        this.$fragments = $root.find('[data-role="fragments"]');
        this.$board = $root.find('[data-role="board"]');
        this.$status = $root.find('[data-role="status"]');
        this.fragments = fragments;
        this.digits = fragments.map(function () { return 0; }).concat(0);
        this.solved = false;
    }

    CrackCodeLevel.prototype.init = function () {
        var self = this;

        this.fragments.forEach(function (fragment) {
            var $fragment = $('<span class="code-fragment"></span>');
            $fragment.attr('data-fragment', fragment).text(fragment);
            self.$fragments.append($fragment);
        });

        this.digits.forEach(function (digit, index) {
            var $control = $('<div class="code-digit-control"></div>');
            var $up = $('<button type="button" class="code-step code-step--up" aria-label="Increase digit"></button>').text('▲');
            var $digit = $('<span class="code-digit" aria-live="off"></span>').text(digit);
            var $down = $('<button type="button" class="code-step code-step--down" aria-label="Decrease digit"></button>').text('▼');
            $control.attr('data-digit-index', index).append($up, $digit, $down);
            self.$board.append($control);
        });

        this.$root.on('click', '.code-step', function () {
            var $control = $(this).closest('.code-digit-control');
            var index = Number($control.attr('data-digit-index'));
            var direction = $(this).hasClass('code-step--up') ? 1 : -1;
            self.changeDigit(index, direction);
        });

        this.update();
    };

    CrackCodeLevel.prototype.changeDigit = function (index, direction) {
        this.digits[index] = (this.digits[index] + direction + 10) % 10;
        this.$board.find('[data-digit-index="' + index + '"] .code-digit').text(this.digits[index]);
        this.update();
    };

    CrackCodeLevel.prototype.update = function () {
        var present = {};
        var self = this;

        for (var i = 0; i < this.digits.length - 1; i++) {
            present[String(this.digits[i]) + String(this.digits[i + 1])] = true;
        }

        this.$fragments.find('.code-fragment').each(function () {
            var fragment = $(this).attr('data-fragment');
            $(this).toggleClass('is-found', Boolean(present[fragment]));
        });

        var complete = this.fragments.every(function (fragment) {
            return Boolean(present[fragment]);
        });

        if (complete && !this.solved) {
            this.solved = true;
            var level = this.$root.attr('data-level');
            $('.crack-code-tabs a[href="#crack-code-level-' + level + '"]').closest('li').addClass('success');
            this.$status.text('Every fragment appears in the reconstructed code.');
            $('#congratulations_modal').modal('show');
        }
    };

    $('.crack-code-level').each(function () {
        var $level = $(this);
        var levelIndex = Number($level.attr('data-level')) - 1;
        new CrackCodeLevel($level, levels[levelIndex]).init();
    });
});
