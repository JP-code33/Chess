export function createStartingBoard() {
    return [
        ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
        ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
        ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"],
    
    ]
}

export function getPieceMoves(board, row, col) {
    const piece = board[row][col]
    if(!piece) {
        return[]
    }
    
    const color = piece[0]
    const type = piece[1]
    const moves = []
    function addMove(targetRow, targetCol) {
        if(targetRow < 0 || targetRow > 7 || targetCol < 0 || targetCol > 7) {
            return false
        }
        const target = board[targetRow][targetCol]
        if(target && target[0] === color) {
            return false
        }
        moves.push({row: targetRow, col: targetCol})

        return !target
    }

    if(type === "P") {
        const direction = color === "w" ? -1 : 1
        const startingRow = color === "w" ? 6 : 1
        const oneStep = row + direction
        if(oneStep >= 0 && oneStep <= 7 && !board[oneStep][col]) {
            moves.push({row: oneStep, col: col})
            const twoStep = row + direction * 2 
            if(row === startingRow && !board[twoStep][col]) {
                moves.push({row: twoStep, col: col})
            }
        }
        for(const offset of [-1, 1]) {
            const targetCol = col + offset
            const targetRow = row + direction
            if(targetRow >= 0 && targetRow <= 7 && targetCol >= 0 && targetCol <= 7) {
                const target = board[targetRow][targetCol]
                if(target && target[0] !== color) {
                    moves.push({row: targetRow, col: targetCol})
                }
            }
        }
    }

    

    if(type === "N") {
        const directions = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
        for(const[rowChange, colChange] of directions) {
            addMove(row + rowChange, col + colChange)
        }
    }

    if(type === "B" || type === "R" || type === "Q") {
        const directions = []
        if(type === "B" || type === "Q") {
            directions.push([-1, -1], [-1, 1], [1, -1], [1, 1])
        }
        if(type === "R" || type === "Q") {
            directions.push([-1, 0], [1, 0], [0, -1], [0, 1])
        }
        for(const [rowChange, colChange] of directions) {
            let targetRow = row + rowChange
            let targetCol = col + colChange
            while(addMove(targetRow, targetCol)) {
                targetRow += rowChange
                targetCol += colChange
            }
        }
    }


    if(type === "K") {
        for(let rowChange = -1; rowChange <= 1; rowChange++) {
            for(let colChange = -1; colChange <= 1; colChange ++) {
                if(rowChange === 0 && colChange === 0) {
                    continue
                }
                addMove(row + rowChange, col + colChange)
            }
        }
    }

    return moves
}