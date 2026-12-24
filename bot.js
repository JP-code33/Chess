import { getLegalMoves } from "./chessEngine"

const pieceValues = {P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000}

export function evaluationBoard(board) {
    let score = 0
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece) {
                const value = pieceValues[piece[1]]
                if(piece[0] === "w") {
                    score += value
                } else {
                    score -= value
                }
            }
        }
    }
    return score
}

export function getAllLegalmoves(board, color, castlingRights, enPassantTarget) {
    const allMoves = []
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece && piece[0] === color) {
                const moves = getLegalMoves(board, row, col, castlingRights, enPassantTarget)
                moves.forEach(move => {allMoves.push({fromRow: row, fromCol: col, toRow: move.row, toCol: move.col, enPassant: move.enPassant || false, castle: move.castle || null})})
            }
        }
    }
    return allMoves
}

export function simulateMove(board, move) {
    const newBoard = board.map(row => [...row])
    const piece = newBoard[move.fromRow][move.fromCol]
    newBoard[move.toRow][move.toCol] = piece
    if(piece[1] === "P" && (move.toRow === 0 || move.toRow === 7)) {
        newBoard[move.toRow][move.toCol] = piece[0] + "Q"
    }
    newBoard[move.fromRow][move.fromCol] = null
    if(move.enPassant) {
        newBoard[move.fromRow][move.toCol] = null
    }
    if(move.castle) {
        const row = move.fromRow
        if(move.toCol > move.fromCol) {
            newBoard[row][5] = newBoard[row][7]
            newBoard[row][7] = null
        } else {
            newBoard[row][3] = newBoard[row][0]
            newBoard[row][0] = null
        }
    }
    return newBoard
}