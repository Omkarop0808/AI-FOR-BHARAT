/**
 * Mock implementation of VS Code API for testing
 */

export enum ExtensionMode {
  Production = 1,
  Development = 2,
  Test = 3
}

export enum EndOfLine {
  LF = 1,
  CRLF = 2
}

export enum TextEditorCursorStyle {
  Line = 1,
  Block = 2,
  Underline = 3,
  LineThin = 4,
  BlockOutline = 5,
  UnderlineThin = 6
}

export enum TextEditorLineNumbersStyle {
  Off = 0,
  On = 1,
  Relative = 2
}

export enum ViewColumn {
  Active = -1,
  Beside = -2,
  One = 1,
  Two = 2,
  Three = 3,
  Four = 4,
  Five = 5,
  Six = 6,
  Seven = 7,
  Eight = 8,
  Nine = 9
}

export enum SymbolKind {
  File = 0,
  Module = 1,
  Namespace = 2,
  Package = 3,
  Class = 4,
  Method = 5,
  Property = 6,
  Field = 7,
  Constructor = 8,
  Enum = 9,
  Interface = 10,
  Function = 11,
  Variable = 12,
  Constant = 13,
  String = 14,
  Number = 15,
  Boolean = 16,
  Array = 17,
  Object = 18,
  Key = 19,
  Null = 20,
  EnumMember = 21,
  Struct = 22,
  Event = 23,
  Operator = 24,
  TypeParameter = 25
}

export class Position {
  constructor(public line: number, public character: number) {}
}

export class Range {
  constructor(public start: Position, public end: Position) {}
  
  contains(positionOrRange: Position | Range): boolean {
    if (positionOrRange instanceof Position) {
      return positionOrRange.line >= this.start.line && 
             positionOrRange.line <= this.end.line;
    } else {
      return this.contains(positionOrRange.start) && 
             this.contains(positionOrRange.end);
    }
  }
}

export class Selection extends Range {
  constructor(
    public anchor: Position,
    public active: Position
  ) {
    super(anchor, active);
  }
}

export class Uri {
  static file(path: string): Uri {
    return new Uri('file', '', path, '', '');
  }

  static parse(value: string): Uri {
    return new Uri('file', '', value, '', '');
  }

  constructor(
    public scheme: string,
    public authority: string,
    public path: string,
    public query: string,
    public fragment: string
  ) {}

  get fsPath(): string {
    return this.path;
  }
}

export const window = {
  showInformationMessage: jest.fn(),
  showErrorMessage: jest.fn(),
  showWarningMessage: jest.fn(),
  createOutputChannel: jest.fn(() => ({
    appendLine: jest.fn(),
    show: jest.fn(),
    dispose: jest.fn()
  })),
  createWebviewPanel: jest.fn(),
  withProgress: jest.fn((options, task) => task({ report: jest.fn() })),
  activeTextEditor: undefined
};

export const workspace = {
  getConfiguration: jest.fn(() => ({
    get: jest.fn(),
    update: jest.fn(),
    has: jest.fn()
  })),
  workspaceFolders: [],
  onDidChangeConfiguration: jest.fn(),
  onDidSaveTextDocument: jest.fn(),
  onDidChangeTextDocument: jest.fn()
};

export const commands = {
  registerCommand: jest.fn(),
  executeCommand: jest.fn()
};

export const ProgressLocation = {
  SourceControl: 1,
  Window: 10,
  Notification: 15
};

export const TextEdit = {
  insert: jest.fn(),
  delete: jest.fn(),
  replace: jest.fn()
};

export class WorkspaceEdit {
  constructor() {}
}

export interface TextDocument {
  uri: Uri;
  fileName: string;
  isUntitled: boolean;
  languageId: string;
  version: number;
  isDirty: boolean;
  isClosed: boolean;
  eol: EndOfLine;
  lineCount: number;
  save(): Thenable<boolean>;
  getText(range?: Range): string;
  getWordRangeAtPosition(position: Position, regex?: RegExp): Range | undefined;
  validateRange(range: Range): Range;
  validatePosition(position: Position): Position;
  positionAt(offset: number): Position;
  offsetAt(position: Position): number;
  lineAt(line: number | Position): any;
}

export interface TextEditor {
  document: TextDocument;
  selection: Selection;
  selections: Selection[];
  visibleRanges: Range[];
  options: any;
  viewColumn?: ViewColumn;
  edit(callback: any): Thenable<boolean>;
  insertSnippet(snippet: any, location?: any, options?: any): Thenable<boolean>;
  setDecorations(decorationType: any, rangesOrOptions: any): void;
  revealRange(range: Range, revealType?: any): void;
  show(column?: ViewColumn): void;
  hide(): void;
}

export interface DocumentSymbol {
  name: string;
  detail: string;
  kind: SymbolKind;
  range: Range;
  selectionRange: Range;
  children: DocumentSymbol[];
}

export interface ExtensionContext {
  subscriptions: any[];
  workspaceState: any;
  globalState: any;
  extensionPath: string;
  extensionUri: Uri;
  environmentVariableCollection: any;
  extensionMode: ExtensionMode;
  storageUri?: Uri;
  globalStorageUri: Uri;
  logUri: Uri;
  storagePath?: string;
  globalStoragePath: string;
  logPath: string;
  asAbsolutePath(relativePath: string): string;
  secrets: any;
  extension: any;
}
