import { createStartingBoard, getPieceMoves } from "./chessEngine.js"
const testBoard = createStartingBoard()
console.log("Starting board:", testBoard)
console.log("White pawn moves: ", getPieceMoves(testBoard, 6, 4))
console.log("White knight moves: ", getPieceMoves(testBoard, 7, 1))
console.log("White bishop:", getPieceMoves(testBoard, 7, 2))
console.log("White rook:", getPieceMoves(testBoard, 7, 0))
console.log("White queen:", getPieceMoves(testBoard, 7, 3))
console.log("White king:", getPieceMoves(testBoard, 7, 4))
const bishopTest = createStartingBoard()
bishopTest[6][3] = null
bishopTest[5][3] = null
console.log("Bishop after clearing path", getPieceMoves(bishopTest, 7, 2))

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
            chessboard.appendChild(square)
         }
    }
}

createBoard()