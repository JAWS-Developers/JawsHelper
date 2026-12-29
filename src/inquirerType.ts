import { ProjectContext } from "./utils/project"

export type FirstActionType = {
    label: string
    action: (context: ProjectContext) => Promise<void>
    isAvailable: (context: ProjectContext) => boolean
}
