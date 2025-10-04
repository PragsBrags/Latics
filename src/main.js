import { Lexer } from "./lexer.js";
import { Parser } from "./parser.js";
import render from "./renderer.js";
import readline from 'readline';

async function getInput(){
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise ((resolve) => {
        rl.question('>',(input) => {
            rl.close();
            resolve(input);
        })
    })
}

async function main (){
    while(true){
        const input = await getInput();
        if(input === '#quit') {
            console.log("Exiting");
            break;
        }
        
        let lexer = new Lexer(input);
        let token = lexer.tokenize();
        let parsed = new Parser(JSON.parse(token));
        let AST = parsed.parse();
        render(AST);

    }
}

main();