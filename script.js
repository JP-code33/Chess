import { createStartingBoard, getPieceMoves } from "./chessEngine.js"
let board = createStartingBoard()
let selectedSquare = null
let possibleMoves = []


const chessboard = document.getElementById("chessboard")
const startingPosition = [
    ["♜", "♞", "♝", "♛", "♚", "♝", "♞", "♜"],
    ["♟", "♟", "♟", "♟", "♟", "♟", "♟", "♟"],
    ["", "", "", "", "", "", "", "",],
    ["", "", "", "", "", "", "", "",],
    ["", "", "", "", "", "", "", "",],
    ["", "", "", "", "", "", "", "",],
    ["♙", "♙", "♙", "♙", "♙", "♙", "♙", "♙"],
    ["♖", "♘", "♗", "♕", "♔", "♗", "♘", "♖"]
]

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
            const piece = startingPosition[row][col]
            if(piece != "") {
                const pieceElement = document.createElement("span")
                pieceElement.textContent = piece
                pieceElement.classList.add("piece")
                if("♙♖♘♗♕♔".includes(piece)) {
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

createBoard()

chessboard.addEventListener("click", function(event) {
    const square = event.target.closest(".square")
    if(!square) {
        return
    }
    const row = Number(square.dataset.row)
    const col = Number(square.dataset.col)
    const piece = board[row][col]
    if(piece) {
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
    } else {
        console.log("Empty square selected")
    }
})