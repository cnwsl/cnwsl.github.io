(function (global) {
  'use strict';

  var DIFFICULTY = {
    beginner: { name: '初级', rows: 9, cols: 9, mines: 10 },
    intermediate: { name: '中级', rows: 16, cols: 16, mines: 40 },
    expert: { name: '高级', rows: 16, cols: 30, mines: 99 }
  };

  var RANGE = {
    rows: { min: 5, max: 40 },
    cols: { min: 5, max: 60 }
  };

  function validateCustom(rows, cols, mines) {
    var errors = [];
    var rowsValid = Number.isInteger(rows) && rows >= RANGE.rows.min && rows <= RANGE.rows.max;
    var colsValid = Number.isInteger(cols) && cols >= RANGE.cols.min && cols <= RANGE.cols.max;
    if (!rowsValid) {
      errors.push('行数需在 ' + RANGE.rows.min + '-' + RANGE.rows.max + ' 之间');
    }
    if (!colsValid) {
      errors.push('列数需在 ' + RANGE.cols.min + '-' + RANGE.cols.max + ' 之间');
    }
    if (rowsValid && colsValid) {
      var maxMines = rows * cols - 9;
      if (!Number.isInteger(mines) || mines < 1 || mines > maxMines) {
        errors.push('雷数需在 1 到 ' + maxMines + ' 之间');
      }
    } else {
      if (!Number.isInteger(mines) || mines < 1) {
        errors.push('雷数需为正整数');
      }
    }
    return {
      valid: errors.length === 0,
      errors: errors
    };
  }

  global.MSConfig = {
    DIFFICULTY: DIFFICULTY,
    RANGE: RANGE,
    validateCustom: validateCustom
  };
})(typeof window !== 'undefined' ? window : this);
