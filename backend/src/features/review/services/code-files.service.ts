import { Inject, Injectable } from '@nestjs/common';
import { CHALLENGE_CODE_SOURCE, type ChallengeCodeSource, type RepoRef } from '../sources/challenge-code-source';
import { selectCodeFiles } from '../domain/code-files';

export interface SourceFile {
  path: string;
  content: string;
}

const READ_BATCH = 8;

/** Lê da porta `ChallengeCodeSource` o código do SHA final que a revisão e a defesa enviam ao `ai`. */
@Injectable()
export class CodeFilesService {
  constructor(@Inject(CHALLENGE_CODE_SOURCE) private readonly source: ChallengeCodeSource) {}

  /** Revisão (REV-01): todos os arquivos de código do SHA, em ordem estável. */
  load(ref: RepoRef): Promise<SourceFile[]> {
    return this.read(ref, []);
  }

  /** Defesa (DEF-04): só os arquivos que a revisão viu, sem os de `omittedFiles`, na mesma ordem. */
  loadReviewed(ref: RepoRef, omittedFiles: readonly string[]): Promise<SourceFile[]> {
    return this.read(ref, omittedFiles);
  }

  private async read(ref: RepoRef, omitted: readonly string[]): Promise<SourceFile[]> {
    const listed = await this.source.listFiles(ref);
    const paths = selectCodeFiles(listed).filter((path) => !omitted.includes(path));
    const files: SourceFile[] = [];
    for (let i = 0; i < paths.length; i += READ_BATCH) {
      const batch = paths.slice(i, i + READ_BATCH);
      const contents = await Promise.all(batch.map((path) => this.source.readFile(ref, path)));
      batch.forEach((path, j) => files.push({ path, content: contents[j]! }));
    }
    return files;
  }
}
