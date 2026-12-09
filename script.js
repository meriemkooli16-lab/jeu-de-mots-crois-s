
/* =================================
   1. GAME DATA
================================= */

// Dimensions of the crossword grid
const ROWS = 5;
const COLS = 5;

// Words and their positions
const words = [
    {
        id: 1,
        word: "STAR",
        row: 2,
        col: 1,
        direction: "horizontal",
        clue: "Astre qui brille dans le ciel la nuit."
    },
    {
        id: 2,
        word: "APE",
        row: 4,
        col: 1,
        direction: "horizontal",
        clue: "Animal similar to a monkey."
    },
    {
        id: 3,
        word: "BUS",
        row: 0,
        col: 1,
        direction: "vertical",
        clue: "Means of transport for many passengers."
    },
    {
        id: 4,
        word: "TOP",
        row: 2,
        col: 2,
        direction: "vertical",
        clue: "The opposite of bottom."
    },
    {
        id: 5,
        word: "AGE",
        row: 2,
        col: 3,
        direction: "vertical",
        clue: "Nombre d'années vécues."
    }
];


/* =================================
   2. SELECT HTML ELEMENTS
================================= */

const grid = document.getElementById("crossword-grid");

const horizontalClues =
    document.getElementById("horizontal-clues");

const verticalClues =
    document.getElementById("vertical-clues");

const scoreDisplay = document.getElementById("score");

const progressDisplay = document.getElementById("progress");

const progressFill = document.getElementById("progress-fill");

const timerDisplay = document.getElementById("timer");

const message = document.getElementById("message");

const checkButton = document.getElementById("check-btn");

const hintButton = document.getElementById("hint-btn");

const resetButton = document.getElementById("reset-btn");


/* =================================
   3. GAME VARIABLES
================================= */

let cells = {};

let activeCells = {};

let score = 0;

let hintPenalty = 0;

let seconds = 0;

let activeWord = null;

let timerInterval;


/* =================================
   4. CREATE CROSSWORD DATA
================================= */

function prepareGrid() {

    // Reset the grid data
    cells = {};
    activeCells = {};

    words.forEach(function(entry) {

        for (let i = 0; i < entry.word.length; i++) {

            let row = entry.row;
            let col = entry.col;

            if (entry.direction === "horizontal") {
                col += i;
            } else {
                row += i;
            }

            let key = row + "-" + col;

            if (!cells[key]) {

                cells[key] = {
                    row: row,
                    col: col,
                    letter: entry.word[i],
                    words: []
                };

            }

            cells[key].words.push(entry.id);

        }

    });

}


/* =================================
   5. CREATE HTML GRID
================================= */

function createGrid() {

    grid.innerHTML = "";

    for (let row = 0; row < ROWS; row++) {

        for (let col = 0; col < COLS; col++) {

            let key = row + "-" + col;

            let cellData = cells[key];

            if (cellData) {

                let input = document.createElement("input");

                input.type = "text";

                input.maxLength = 1;

                input.className = "cell";

                input.autocomplete = "off";

                input.spellcheck = false;

                input.dataset.row = row;
                input.dataset.col = col;

                input.setAttribute(
                    "aria-label",
                    "Row " + (row + 1) + ", column " + (col + 1)
                );

                grid.appendChild(input);

                activeCells[key] = input;

                // Detect user typing
                input.addEventListener("input", handleInput);

                // Detect keyboard arrows
                input.addEventListener("keydown", handleKeyboard);

                // Detect selected cell
                input.addEventListener("focus", function() {
                    highlightActiveClue(row, col);
                });

                // Select the word by clicking a cell
                input.addEventListener("click", function() {
                    chooseWord(row, col);
                });

            } else {

                let blackCell = document.createElement("div");

                blackCell.className = "black-cell";

                grid.appendChild(blackCell);

            }

        }

    }

}


/* =================================
   6. DISPLAY CLUES
================================= */

function displayClues() {

    horizontalClues.innerHTML = "";
    verticalClues.innerHTML = "";

    words.forEach(function(entry) {

        let button = document.createElement("button");

        button.className = "clue";

        button.textContent = entry.id + ". " + entry.clue;

        button.addEventListener("click", function() {

            activeWord = entry;

            let firstCell = getCell(
                entry.row,
                entry.col
            );

            if (firstCell) {
                firstCell.focus();
            }

            updateClueStyle();

        });

        if (entry.direction === "horizontal") {

            horizontalClues.appendChild(button);

        } else {

            verticalClues.appendChild(button);

        }

    });

}


/* =================================
   7. GET CELL
================================= */

function getCell(row, col) {

    return activeCells[row + "-" + col];

}


/* =================================
   8. SELECT WORD
================================= */

function chooseWord(row, col) {

    let matchingWords = words.filter(function(entry) {

        for (let i = 0; i < entry.word.length; i++) {

            let r = entry.row;
            let c = entry.col;

            if (entry.direction === "horizontal") {
                c += i;
            } else {
                r += i;
            }

            if (r === row && c === col) {
                return true;
            }

        }

        return false;

    });

    if (matchingWords.length > 0) {

        // Keep the selected word if possible
        let sameWord = matchingWords.find(function(entry) {
            return activeWord && entry.id === activeWord.id;
        });

        activeWord = sameWord || matchingWords[0];

        updateClueStyle();

    }

}


/* =================================
   9. HIGHLIGHT ACTIVE CLUE
================================= */

function highlightActiveClue(row, col) {

    chooseWord(row, col);

}


/* =================================
   10. UPDATE CLUE STYLE
================================= */

function updateClueStyle() {

    let clueButtons = document.querySelectorAll(".clue");

    clueButtons.forEach(function(button) {

        button.classList.remove("active");

    });

    if (!activeWord) return;

    let allClues = [
        ...horizontalClues.children,
        ...verticalClues.children
    ];

    let index = words.findIndex(function(entry) {
        return entry.id === activeWord.id;
    });

    if (allClues[index]) {
        allClues[index].classList.add("active");
    }

}


/* =================================
   11. HANDLE USER INPUT
================================= */

function handleInput(event) {

    let input = event.target;

    // Convert letter to uppercase
    input.value = input.value
        .toUpperCase()
        .replace(/[^A-Z]/g, "")
        .slice(0, 1);

    if (input.value !== "") {

        if (seconds === 0) {
            startTimer();
        }

    }

    // Verify the current letter
    verifyCell(input);

    // Update score and progress
    updateGame();

    // Move to the next cell
    if (input.value !== "") {
        moveNext(input);
    }

}


/* =================================
   12. VERIFY ONE CELL
================================= */

function verifyCell(input) {

    let row = Number(input.dataset.row);

    let col = Number(input.dataset.col);

    let key = row + "-" + col;

    let correctLetter = cells[key].letter;

    input.classList.remove("correct", "incorrect");

    if (input.value === correctLetter) {

        input.classList.add("correct");

    } else if (input.value !== "") {

        input.classList.add("incorrect");

    }

}


/* =================================
   13. MOVE TO NEXT CELL
================================= */

function moveNext(input) {

    if (!activeWord) return;

    let row = Number(input.dataset.row);

    let col = Number(input.dataset.col);

    if (activeWord.direction === "horizontal") {

        col++;

    } else {

        row++;

    }

    let nextCell = getCell(row, col);

    if (nextCell) {
        nextCell.focus();
    }

}


/* =================================
   14. KEYBOARD NAVIGATION
================================= */

function handleKeyboard(event) {

    let row = Number(event.target.dataset.row);

    let col = Number(event.target.dataset.col);

    let nextRow = row;
    let nextCol = col;

    if (event.key === "ArrowRight") {
        nextCol++;
    }

    else if (event.key === "ArrowLeft") {
        nextCol--;
    }

    else if (event.key === "ArrowDown") {
        nextRow++;
    }

    else if (event.key === "ArrowUp") {
        nextRow--;
    }

    else {
        return;
    }

    let nextCell = getCell(nextRow, nextCol);

    if (nextCell) {

        event.preventDefault();

        nextCell.focus();

    }

}


/* =================================
   15. CHECK WORDS
================================= */

function isWordCorrect(entry) {

    for (let i = 0; i < entry.word.length; i++) {

        let row = entry.row;
        let col = entry.col;

        if (entry.direction === "horizontal") {
            col += i;
        } else {
            row += i;
        }

        let input = getCell(row, col);

        if (!input || input.value !== entry.word[i]) {
            return false;
        }

    }

    return true;

}


/* =================================
   16. UPDATE SCORE AND PROGRESS
================================= */

function updateGame() {

    let correctCells = 0;

    let totalCells = Object.keys(cells).length;

    // Count correct letters
    Object.keys(activeCells).forEach(function(key) {

        let input = activeCells[key];

        verifyCell(input);

        if (input.value === cells[key].letter) {
            correctCells++;
        }

    });

    // Count completed words
    let solvedWords = 0;

    words.forEach(function(entry) {

        let solved = isWordCorrect(entry);

        if (solved) {
            solvedWords++;
        }

        let clueIndex = words.findIndex(function(word) {
            return word.id === entry.id;
        });

        let allClues = [
            ...horizontalClues.children,
            ...verticalClues.children
        ];

        if (allClues[clueIndex]) {

            allClues[clueIndex].classList.toggle(
                "solved",
                solved
            );

        }

    });

    score = Math.max(0, solvedWords * 20 - hintPenalty);

    let percentage = Math.round(
        (correctCells / totalCells) * 100
    );

    scoreDisplay.textContent = score;

    progressDisplay.textContent = percentage + "%";

    progressFill.style.width = percentage + "%";

    if (solvedWords === words.length) {

        message.textContent =
            "Congratulations! You completed the puzzle! 🎀";

        stopTimer();

    }

}


/* =================================
   17. CHECK ANSWERS BUTTON
================================= */

checkButton.addEventListener("click", function() {

    updateGame();

    let solvedWords = words.filter(isWordCorrect).length;

    if (solvedWords === words.length) {

        message.textContent = "Perfect! All answers are correct! 💗";

    } else {

        message.textContent =
            solvedWords + " / " + words.length +
            " words completed. Keep trying! 🌸";

    }

});


/* =================================
   18. GET A HINT
================================= */

hintButton.addEventListener("click", function() {

    let targetWord = words.find(function(entry) {
        return !isWordCorrect(entry);
    });

    if (!targetWord) {
        message.textContent = "You already solved everything! 💕";
        return;
    }

    let emptyCell = null;

    for (let i = 0; i < targetWord.word.length; i++) {

        let row = targetWord.row;
        let col = targetWord.col;

        if (targetWord.direction === "horizontal") {
            col += i;
        } else {
            row += i;
        }

        let input = getCell(row, col);

        if (input.value !== cells[row + "-" + col].letter) {
            emptyCell = input;
            break;
        }

    }

    if (emptyCell) {

        let row = Number(emptyCell.dataset.row);

        let col = Number(emptyCell.dataset.col);

        emptyCell.value = cells[row + "-" + col].letter;

        hintPenalty += 5;

        verifyCell(emptyCell);

        updateGame();

        emptyCell.focus();

        message.textContent =
            "Here is a little help! ✨ (-5 points)";

    }

});


/* =================================
   19. TIMER
================================= */

function startTimer() {

    if (timerInterval) return;

    timerInterval = setInterval(function() {

        seconds++;

        let minutes = Math.floor(seconds / 60);

        let remainingSeconds = seconds % 60;

        timerDisplay.textContent =
            String(minutes).padStart(2, "0") +
            ":" +
            String(remainingSeconds).padStart(2, "0");

    }, 1000);

}


function stopTimer() {

    clearInterval(timerInterval);

    timerInterval = null;

}


/* =================================
   20. RESET GAME
================================= */

resetButton.addEventListener("click", function() {

    stopTimer();

    seconds = 0;

    score = 0;

    hintPenalty = 0;

    activeWord = null;

    timerDisplay.textContent = "00:00";

    scoreDisplay.textContent = "0";

    progressDisplay.textContent = "0%";

    progressFill.style.width = "0%";

    message.textContent = "";

    Object.values(activeCells).forEach(function(input) {

        input.value = "";

        input.classList.remove("correct", "incorrect");

    });

    updateClueStyle();

    updateGame();

});


/* =================================
   21. START THE GAME
================================= */

prepareGrid();

createGrid();

displayClues();

updateGame();

