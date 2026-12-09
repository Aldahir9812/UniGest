pipeline {
    agent { label 'docker' }

    options {
        disableConcurrentBuilds()
    }

    stages {
        stage('Construir imágenes') {
            steps {
                sh '''
                    set -eu
                    docker build -t "unigest-backend:$GIT_COMMIT" service
                    docker build -t "unigest-frontend:$GIT_COMMIT" client
                '''
            }
        }

        stage('Desplegar y verificar') {
            when {
                anyOf {
                    branch 'test'
                    branch 'prod'
                }
            }
            steps {
                script {
                    withCredentials([file(credentialsId: "unigest-${env.BRANCH_NAME}-env", variable: 'UNIGEST_ENV_FILE')]) {
                        sh '''
                            set -eu
                            export UNIGEST_IMAGE_TAG="$GIT_COMMIT"
                            export UNIGEST_PROXY_ALIAS="unigest-$BRANCH_NAME"
                            docker compose --env-file "$UNIGEST_ENV_FILE" -p "unigest-$BRANCH_NAME" config --quiet
                            docker compose --env-file "$UNIGEST_ENV_FILE" -p "unigest-$BRANCH_NAME" up --no-build --wait --wait-timeout 150
                            docker compose --env-file "$UNIGEST_ENV_FILE" -p "unigest-$BRANCH_NAME" ps
                        '''
                    }
                }
            }
        }
    }
}
