"""角色常量（独立文件避免循环导入：core.permissions 与 models 共用）"""
ROLE_SUPER_ADMIN = "super_admin"
ROLE_EDITOR = "editor"
ROLE_HR = "hr"

ALL_ROLE_NAMES = (ROLE_SUPER_ADMIN, ROLE_EDITOR, ROLE_HR)
