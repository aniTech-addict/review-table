import type { LevelFile } from '@/db/schema';
import type { FileTreeNode } from '@/types/review';

type FolderNode = Extract<FileTreeNode, { type: 'folder' }>;

function sortNodes(nodes: FileTreeNode[]): FileTreeNode[] {
	return nodes
		.map((node) =>
			node.type === 'folder' ? { ...node, children: sortNodes(node.children) } : node,
		)
		.sort((a, b) => {
			if (a.type !== b.type) {
				return a.type === 'folder' ? -1 : 1;
			}
			return a.name.localeCompare(b.name);
		});
}

/**
 * Converts flat relative file paths (e.g. 'main.py', 'utils/validator.py')
 * into a nested tree sorted with folders first, then files alphabetically.
 */
export function buildFileTree(files: LevelFile[]): FileTreeNode[] {
	const root: FileTreeNode[] = [];
	const folderMap = new Map<string, FolderNode>();

	for (const file of files) {
		const segments = file.filePath.split('/').filter(Boolean);
		if (segments.length === 0) continue;

		let currentChildren = root;
		let currentPath = '';

		for (let i = 0; i < segments.length - 1; i++) {
			const segment = segments[i];
			currentPath = currentPath ? `${currentPath}/${segment}` : segment;

			let folder = folderMap.get(currentPath);
			if (!folder) {
				folder = {
					type: 'folder',
					name: segment,
					path: currentPath,
					children: [],
				};
				folderMap.set(currentPath, folder);
				currentChildren.push(folder);
			}
			currentChildren = folder.children;
		}

		const fileName = segments[segments.length - 1];
		currentChildren.push({
			type: 'file',
			name: fileName,
			filePath: file.filePath,
			fileId: file.id,
		});
	}

	return sortNodes(root);
}
