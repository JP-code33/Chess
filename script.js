import { createStartingBoard, getPieceMoves, findKing, isSquareAttacked, isKingInCheck} from "./chessEngine.js"
let board = createStartingBoard()
let selectedSquare = null
let possibleMoves = []
let currentTurn = "w"
const whitePlayer = document.getElementById("whitePlayer")
const blackPlayer = document.getElementById("blackPlayer")
const chessboard = document.getElementById("chessboard")
let moveHistory = []
const previousMoveButton = document.getElementById("previousMoveButton")
previousMoveButton.addEventListener("click", undoMove)
let redoHistory = []
const nextMoveButton = document.getElementById("nextMoveButton")
nextMoveButton.addEventListener("click", redoMove)
const testBoard = createStartingBoard()
testBoard[6][4] = null
testboard[1][4] = null
testBoard[1][4] = "bP"
testBoard[3][4] = null
testBoard[3][4] = "bQ"

console.log("WHite in check", isKingInCheck(testBoard, "w"))


function createBoard() {
    chessboard.innerHTML = ""
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const square = document.createElement("div")
            square.classList.add("square")
            if((row + col) % 2 === 0) {
                square.classList.add("lightSquare")
            } else {
                square.classList.add("darkSquare")
            }
            const piece = board[row][col]
            if(piece != "") {
                const symbol = getPieceSymbol(piece)
                const pieceElement = document.createElement("span")
                pieceElement.textContent = symbol
                pieceElement.classList.add("piece")
                if("♙♖♘♗♕♔".includes(symbol)) {
                    pieceElement.classList.add("whitePiece")
                } else {
                    pieceElement.classList.add("blackPiece")
                }
                square.appendChild(pieceElement)
            }
            square.dataset.row = row
            square.dataset.col = col
            chessboard.appendChild(square)
         }
    }
}

function getPieceSymbol(piece) {
    const pieces = {
        wK: "♔",
        wQ: "♕",
        wR: "♖",
        wB: "♗",
        wN: "♘",
        wP: "♙",
        bK: "♚",
        bQ: "♛",
        bR: "♜",
        bB: "♝",
        bN: "♞",
        bP: "♟",
    }
    return pieces[piece]
}

function updateTurnDisplay() {
    whitePlayer.classList.toggle("activePlayer", currentTurn === "w")
    blackPlayer.classList.toggle("activePlayer", currentTurn === "b")
}

createBoard()
updateTurnDisplay()

console.log("White King", findKing(board, "w"))
console.log("Black King", findKing(board, "b"))
console.log("White in check", isKingInCheck(board, "w"))
console.log("Black in check", isKingInCheck(board, "b"))

function updateMoveHistory() {
    const historyElement = document.getElementById("moveHistory")
    if(moveHistory.length === 0) {
        historyElement.textContent = "No moves yet"
        return
    }
    historyElement.innerHTML = ""
    for(let i = 0; i < moveHistory.length; i += 2) {
        const moveRow = document.createElement("div")
        moveRow.classList.add("moveRow")
        const moveNumber = document.createElement("span")
        moveNumber.textContent = `${Math.floor(i / 2) + 1}.`
        const whiteMove = document.createElement("span")
        whiteMove.textContent = `${moveHistory[i].from} → ${moveHistory[i].to}`
        moveRow.appendChild(moveNumber)
        moveRow.appendChild(whiteMove)
        if(moveHistory[i + 1]) {
            const blackMove = document.createElement("span") 
            blackMove.textContent = `${moveHistory[i + 1].from} → ${moveHistory[i + 1].to}`
            moveRow.appendChild(blackMove)
        }
        historyElement.appendChild(moveRow)
    }
}

function undoMove() {
    if(moveHistory.length === 0) {
        return
    }
    const lastMove = moveHistory.pop()
    redoHistory.push(lastMove)
    board[lastMove.fromRow][lastMove.fromCol] = lastMove.piece
    board[lastMove.toRow][lastMove.toCol] = lastMove.capturedPiece
    currentTurn = currentTurn === "w" ? "b" : "w"
    selectedSquare = null
    possibleMoves = []
    createBoard()
    updateTurnDisplay()
    updateMoveHistory()
}

function redoMove() {
    if(redoHistory.length === 0) {
        return
    }

    const lastMove = redoHistory.pop()
    board[lastMove.toRow][lastMove.toCol] = lastMove.piece
    board[lastMove.fromRow][lastMove.fromCol] = null
    moveHistory.push(lastMove)
    currentTurn = currentTurn === "w" ? "b" : "w"
    selectedSquare = null
    possibleMoves = []
    createBoard()
    updateTurnDisplay()
    updateMoveHistory()
}

chessboard.addEventListener("click", function(event) {
    const square = event.target.closest(".square")
    if(!square) {
        return
    }
    const row = Number(square.dataset.row)
    const col = Number(square.dataset.col)
    const piece = board[row][col]
    if(piece && piece[0] === currentTurn) {
        document.querySelectorAll(".square").forEach(square => {
            square.classList.remove("selectedSquare", "possibleMove", "possibleCapture")
        })
        selectedSquare = {row, col}
        possibleMoves = getPieceMoves(board, row, col)
        
        document.querySelectorAll(".square").forEach(square => {
            square.classList.remove("possibleMove", "possibleCapture")
        })
        
        possibleMoves.forEach(move => {
            const targetSquare = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`)
            if(board[move.row][move.col]) {
                targetSquare.classList.add("possibleCapture")
            } else {
                targetSquare.classList.add("possibleMove")
            }
        })

        document.querySelectorAll(".square").forEach(square => {
            square.classList.remove("selectedSquare")
        })
        
        square.classList.add("selectedSquare")
        console.log("Selected Piece", piece)
        console.log("Possible Moves:", possibleMoves)
    } else if(selectedSquare) {
        const validMove = possibleMoves.some(move => {
            return move.row === row && move.col === col
        })
        if(validMove) {
            const from = getSquareName(selectedSquare.row, selectedSquare.col)
            const to = getSquareName(row, col)
            redoHistory = []
            moveHistory.push({from: from, to: to, piece: board[selectedSquare.row][selectedSquare.col], fromRow: selectedSquare.row, fromCol: selectedSquare.col, toRow: row, toCol: col, capturedPiece: board[row][col]})
            updateMoveHistory()
            board[row][col] = board[selectedSquare.row][selectedSquare.col]
            board[selectedSquare.row][selectedSquare.col] = null
            currentTurn = currentTurn === "w" ? "b" : "w"
            updateTurnDisplay()
            selectedSquare = null
            possibleMoves = []
            createBoard()
        }
    }
})

function getSquareName(row, col) {
    const files = ["a", "b", "c", "d", "e", "f", "g", "h"]
    const rank = 8 - row
    return files[col] + rank
}